"""Retry a lost creation response with exactly the original idempotency key."""
import json
import math
from pathlib import Path
import time
import uuid
from urllib.parse import urlencode
from budget import history, fleet_gate, fits, hourly, check_limit
from transport import ledger, log


def inventory(api):
    result={}
    cursor=None
    seen=set()
    for _ in range(100):
        q=api('?'+urlencode({'cursor':cursor}) if cursor else '')
        for item in q['items']:
            key='/'+str(uuid.UUID(item['machine_id']))
            if key in result:raise ValueError('Machine repeated during listing')
            result[key]=item
        cursor=q.get('next_cursor')
        if not cursor:return result
        if not isinstance(cursor,str) or cursor in seen or len(cursor)>2048:
            raise ValueError('Invalid machine cursor')
        seen.add(cursor)
    raise ValueError('Machine inventory exceeded page limit')


def retry(api,item,spec):
    """Called only inside a fresh reservation for a one-job retry plan."""
    root=Path.cwd()
    with fleet_gate(root):
        pending=root/'pending-machine.json'
        if pending.is_symlink() or not pending.is_file():raise ValueError('No regular pending request')
        if (root/'STOP').exists():raise ValueError('Stopped')
        request=json.loads(pending.read_text())
        name=item['name']
        if spec['jobs']!=[item] or name!=request['tag']:raise ValueError('Wrong pending job')
        cpu,gib=spec['cpu'],spec['gib']
        payload=dict(vcpu=cpu,memory_mib=gib*1024,storage_gib=4,autosleep='120s')
        entry=item.get('entry',spec.get('entry','search'))
        meta=dict(cpu=cpu,gib=gib,disk=4,pack=spec['pack'],entry=entry,work='/var/tmp/work')
        if meta!=request['meta'] or request['payload']!=payload:raise ValueError('Retry differs from original')
        key=str(uuid.UUID(request['request_id']))
        if key!=request['request_id']:raise ValueError('Unexpected request ID')
        age=time.time()-request['at']
        if not math.isfinite(age) or age<0:raise ValueError('Unexpected request time')
        active,_,price=history(root)
        if any(r['tag']==name for r in active) or Path(name+'.json').exists():
            raise ValueError('Job already recorded')
        if not fits(active,cpu,gib):raise ValueError('No room for pending machine')
        amount,cap=check_limit(spec)
        if price+amount+age*hourly(cpu,gib)/3600>cap:raise ValueError('Budget exceeded')
        # A listing alone cannot establish ownership, even for matching sizes.
        # No instance is contacted by ID before the original request returns.
        machines=inventory(api)
        known={r['created'] for r in active}
        log(name,'listed project machines',len(known.intersection(machines)),'of',len(active))
        response=api('','POST',request['payload'],request_id=key)
        path='/'+str(uuid.UUID(response['machine_id']))
        if path in known:raise ValueError('Returned ID already belongs to a project job')
        if any(response[k]!=payload[k] for k in ('vcpu','memory_mib','storage_gib')):
            raise ValueError('Unexpected size for returned ID')
        if response['machine_id']!=path[1:]:raise ValueError('Invalid returned ID')
        if path in machines:
            if any(machines[path][k]!=payload[k] for k in ('vcpu','memory_mib','storage_gib')):
                raise ValueError('Existing machine changed size')
        log(name,'reconciled a previously listed worker' if path in machines else 'request confirmed on retry')
        ledger(name,dict(created=path,at=request['at'],retried=True,**meta))
        pending.unlink()
        return (response,cpu,gib),age
