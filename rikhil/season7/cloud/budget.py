"""Local reservations for simultaneous launchers sharing one run directory."""
from contextlib import contextmanager
import fcntl
import json
import math
from pathlib import Path
import time
import uuid

# Bound the entire project, including old launchers and sleeping workers.
# 20 slots were observed. Use half of a smaller observed allocation for the
# other resources until the account's actual limits are known.
MAX_MACHINES=10
MAX_VCPUS=133
MAX_RAM=76
MAX_DISK=38

def fits(rows,cpu,gib,disk=4):
    return (len(rows)<MAX_MACHINES
            and sum(r['cpu'] for r in rows)+cpu<=MAX_VCPUS
            and sum(r['gib'] for r in rows)+gib<=MAX_RAM
            and sum(r.get('disk',4) for r in rows)+disk<=MAX_DISK)

@contextmanager
def fleet_gate(root):
    """Serialize check, allocation, and creation record across local launchers."""
    with (root/'fleet.lock').open('a') as gate:
        fcntl.flock(gate,fcntl.LOCK_EX)
        yield

# USD/hour used for planning. Recheck provider rates before a new experiment.
def hourly(cores,gib):
    return .04536*cores+.01458*gib+.001

def history(root,now=None):
    log=root/'costs.jsonl'
    rows=[json.loads(line) for line in log.read_text().splitlines() if line] if log.is_file() else []
    gone={r['removed'] for r in rows if r.get('removed')}
    active=[r for r in rows if r.get('created') and r['created'] not in gone]
    price=sum(r.get('estimate',0) for r in rows)
    if now is None:now=time.time()
    for r in active:
        price+=hourly(r['cpu'],r['gib'])*(max(0,now-r['at'])+1)/3600
    return active,len(gone),price

def projected(spec):
    # Include transfer, setup, retries and deletion time in addition to training.
    price=hourly(spec['cpu'],spec['gib'])*(spec.get('timeout',900)+600)/3600
    return price*len(spec['jobs'])

def check_limit(spec):
    amount=projected(spec)
    budget=float(spec['max_usd'])
    if not math.isfinite(budget) or amount>min(budget,250):
        raise ValueError('Batch exceeds configured cost limit')
    limit=float(spec.get('project_max_usd',250))
    if not math.isfinite(limit) or not 0<limit<=5000 or amount>limit:
        raise ValueError('Invalid project estimate limit')
    return amount,limit

@contextmanager
def reservation(root,spec,*,retry_pending=False):
    """Hold the planned price and output names across parallel launches.

    Keep stale records after an abrupt exit, so a restart is conservative.
    The local estimate does not include other machines in the same account.
    """
    amount,limit=check_limit(spec)
    own_limit=limit
    names={j['name'] for j in spec['jobs']}
    releases=root/'reservations'
    releases.mkdir(exist_ok=True)
    record=releases/(uuid.uuid4().hex+'.json')
    with (root/'budget.lock').open('a') as gate:
        fcntl.flock(gate,fcntl.LOCK_EX)
        open_jobs,_,price=history(root)
        # Treat VMs launched by older tools as if another two hours remained.
        older={r['tag']:r for r in open_jobs}
        pending=set()
        for path in releases.glob('*.json'):
            state=json.loads(path.read_text())
            price+=state['estimate']
            pending.update(state['names'])
            limit=min(limit,state['limit'])
        for tag,row in older.items():
            if tag not in pending:
                price+=2*hourly(row['cpu'],row['gib'])
        if not math.isfinite(price) or price+amount>limit:
            raise ValueError('Combined project estimates exceed the limit')
        # An abandoned create can share a reservation with other jobs that
        # are still running. Allow only a second full-cost reservation for
        # that one pending request. retry() consumes the original key while
        # holding the fleet gate and never creates an unrelated request.
        if retry_pending:
            request=root/'pending-machine.json'
            if request.is_symlink() or not request.is_file() or names!={json.loads(request.read_text())['tag']}:
                raise ValueError('Reservation does not match the pending request')
            pending-=names
        if names & (pending|set(older)) or any((root/(name+'.json')).exists() for name in names):
            raise ValueError('Output name already in use')
        # Respect all current limits while allocating. Only this plan's
        # own limit survives beyond the lifetime of the other plans.
        record.write_text(json.dumps(dict(estimate=amount,names=sorted(names),limit=own_limit)))
    try:
        yield
    finally:
        with (root/'budget.lock').open('a') as gate:
            fcntl.flock(gate,fcntl.LOCK_EX)
            record.unlink()
