"""Recover outputs of specified interrupted launchers. Never creates a machine."""
from contextlib import ExitStack
import argparse
import base64
import concurrent.futures
import fcntl
import gzip
import hashlib
import json
import math
import os
from pathlib import Path
import re
import time
import uuid
from urllib.parse import urlencode

from budget import history, hourly
from transport import collect, ledger, log, wait_destroy

ROOT=Path(__file__).resolve().parents[2]/'runs/s7'
PENDING={'running','queued','wake_in_progress'}
TAG=r'[a-z0-9][a-z0-9_-]{0,89}'

def selected(rows,names):
    if not names or len(set(names))!=len(names):
        raise ValueError('Expected distinct job names')
    result=[]
    for tag in names:
        if not re.fullmatch(TAG,tag):raise ValueError('Invalid name')
        entry,=[r for r in rows if r['tag']==tag]
        path=entry['created']
        if '/'+str(uuid.UUID(path[1:]))!=path:raise ValueError('Invalid ID')
        if sum(r['created']==path for r in rows)!=1:raise ValueError('Duplicate machine')
        if not 0<entry['cpu']<=16 or not 0<entry['gib']<=16 or not math.isfinite(entry['at']):
            raise ValueError('Invalid creation record')
        result.append(entry)
    return result

def trainer(row,items):
    matches=[]
    for item in items:
        if row['created']!='/'+item['machine_id']:raise ValueError('Wrong machine')
        command=item['command']
        if not isinstance(command,list) or len(command)!=3 or command[:2]!=['sh','-c']:continue
        if not command[2].startswith(('cd /tmp/work && ','cd /var/tmp/work && ')):continue
        token=r'\bseason7/[a-z0-9_/-]+[.](?:js|py) '+re.escape(row['tag'])+r'(?: |$)'
        if re.search(token,command[2]) and 'S4_DEDICATED=1' in command[2]:
            if not re.fullmatch('[a-zA-Z0-9_-]{1,160}',item['execution_id']):raise ValueError('Invalid execution')
            matches.append(item)
    if len(matches)!=1:raise ValueError('No unique training command')
    return matches[0]

def executions(api,path):
    # Transfers from a previous process may occupy the whole first page.
    result=[]
    cursor=None
    seen=set()
    for _ in range(128):
        page=api(path+'/executions'+(('?'+urlencode({'cursor':cursor})) if cursor else ''))
        result.extend(page['items'])
        cursor=page.get('next_cursor')
        if not cursor:return result
        if not isinstance(cursor,str) or cursor in seen or len(cursor)>2048:
            raise ValueError('Invalid execution cursor')
        seen.add(cursor)
    raise ValueError('Too many execution pages')

def persist(root,name,raw,succeeded):
    data=json.loads(raw)
    usage=data['usage']
    if 'name' in data and data['name']!=name:raise ValueError('Wrong result')
    if any(type(usage[k])!=int or usage[k]<=0 for k in ('jobs','ticks')) or usage['ticks']<usage['jobs']:
        raise ValueError('Invalid counters')
    complete=succeeded and data.get('done') is not False and data.get('complete') is not False
    target=root/(name+('.json' if complete else '-partial.json'))
    def matches(p):
        if p.is_symlink():raise ValueError('Unsafe output')
        return p.exists() and json.loads(p.read_text())==data
    if not matches(target) and target.exists():
        target=root/(name+'-recovered-'+hashlib.sha256(raw).hexdigest()[:16]+'.json')
        complete=False
    if not matches(target):
        tmp=root/(name+'-'+uuid.uuid4().hex+'.part')
        try:
            with tmp.open('xb') as f:
                f.write(raw)
                f.flush()
                os.fsync(f.fileno())
            os.link(tmp,target)
        finally:tmp.unlink(missing_ok=True)
    if not matches(target):raise ValueError('Saved result mismatch')
    return complete,target,usage

def recover(row):
    from api import api,ApiError
    name=row['tag']
    path=row['created']
    def finish(success):
        elapsed=max(0,time.time()-row['at'])
        estimate=hourly(row['cpu'],row['gib'])*(elapsed+1)/3600
        ledger(name,dict(removed=path,elapsed=elapsed,estimate=estimate,completed=success,recovered=True))
        log(name,'confirmed deleted','$%.5f'%estimate)
        return True
    for attempt in range(6):
        try:
            try:detail=api(path)
            except ApiError as e:
                if e.args[0] in (404,410):return finish(False)
                raise
            if detail['machine_id']!=path[1:]:raise ValueError('Wrong machine')
            if detail['status']['phase']=='destroyed':return finish(False)
            if detail['vcpu']!=row['cpu'] or detail['memory_mib']!=row['gib']*1024:
                raise ValueError('Machine size mismatch')
            state=trainer(row,executions(api,path))
            log(name,detail['status']['phase'],state['status'])
            deadline=time.monotonic()+max(180,5000-(time.time()-row['at']))
            while state['status'] in PENDING:
                if time.monotonic()>deadline:raise RuntimeError('Trainer still running')
                time.sleep(36)
                state=api(path+'/executions/'+state['execution_id'])
            success=state['status']=='succeeded' and state.get('exit_code')==0
            log(name,'retrieving',state['status'])
            raw=gzip.decompress(base64.b64decode(collect(path,name,work=row.get('work','/tmp/work')),validate=True))
            complete,out,usage=persist(ROOT,name,raw,success)
            log(name,'saved',out.name,usage['jobs'],usage['ticks'])
            if wait_destroy(path,name):return finish(complete)
            log(name,'unconfirmed deletion')
            return False
        except (ApiError,RuntimeError,OSError,ValueError,KeyError,EOFError) as e:
            log(name,'retry',attempt+1,type(e).__name__,str(e)[:65] if isinstance(e,(ApiError,ValueError)) else '')
            if isinstance(e,ValueError) and not isinstance(e,json.JSONDecodeError):return False
            time.sleep(min(60,4*2**attempt))
    return False

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('names',nargs='+')
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    os.chdir(ROOT)
    with ExitStack() as stack:
        if not all(re.fullmatch(TAG,n) for n in args.names):raise ValueError('Invalid name')
        for tag in sorted(set(args.names)):
            guard=stack.enter_context((ROOT/('recover-'+tag+'.lock')).open('a'))
            fcntl.flock(guard,fcntl.LOCK_EX|fcntl.LOCK_NB)
        active,_,price=history(ROOT)
        jobs=selected(active,args.names)
        print('Recovery targets',len(jobs),'of',len(active),'estimated project USD',round(price,3),flush=True)
        if not args.apply:return
        from api import api
        listed=api()['items']
        ids={q['machine_id'] for q in listed}
        log('account','targets listed',sum(r['created'][1:] in ids for r in jobs),'of',len(jobs))
        with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:
            done=list(pool.map(recover,jobs))
        active,removed,price=history(ROOT)
        ids={q['machine_id'] for q in api()['items']}
        log('account','remaining targets',sum(r['created'][1:] in ids for r in jobs),'open project',len(active),'confirmed deletions',removed,'estimated USD',round(price,3))
        if not all(done):raise SystemExit(1)
if __name__=='__main__':main()
