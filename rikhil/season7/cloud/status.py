"""Read training counters for our ledger's active machines. No remote writes."""
import concurrent.futures
import json
import re
import sys
import time
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
RUNS=ROOT/'runs/s7'
from budget import history
def ledger():
    return history(RUNS)

def counters(output,tag):
    for line in reversed(output.splitlines()):
        cols=line.split()
        if len(cols)<3:continue
        labelled=re.search(r'\bjobs (\d+) ticks (\d+)',line)
        if labelled:return tuple(map(int,labelled.groups()))
        if line.startswith('Contrast progress '):
            try:
                q=json.loads(line[len('Contrast progress '):])
                if 0<q['jobs']<=q['ticks']:return q['jobs'],q['ticks']
            except (ValueError,KeyError,TypeError):continue
        if tag.startswith('venture-') and len(cols)==9 and cols[0].isdigit():offset=6
        elif tag.startswith(('final-','venture-','cascade-')) and cols[0].isdigit():offset=0
        elif cols[0]==tag and tag.startswith(('intercept-','contact-','squint-','lens-','response-')):offset=1
        elif cols[0].lower() in ('tandem','luff','relay','fjord','towline') and tag.startswith('breakwater-'+cols[0].lower()+'-'):
            # First two numbers count completed and scheduled openings.
            # A single opening can branch to many full simulations.
            if len(cols)!=6 or not all(q.isdigit() for q in cols[1:]):continue
            current,total,jobs,ticks,_=map(int,cols[1:])
            if 0<current<=total and current<=jobs<=ticks:return jobs,ticks
            continue
        elif cols[0]=='Gust' and tag.startswith('gust-'):offset=1
        elif cols[0] in ('selection','trial',tag):offset=2
        elif cols[0] in ('sampling','training'):offset=3
        elif tag.startswith('wild7-') and cols[1].isdigit():offset=2
        elif cols[0].isdigit() and tag.startswith('exploiter7') and len(cols)>5 and len(cols[2])==8:offset=3
        elif cols[0] in ('heldout','Parallax','complete','Contrast'):offset=1
        elif cols[0].isdigit():offset=1
        else:continue
        try:
            jobs,ticks=map(int,cols[offset:offset+2])
            if 0<jobs<=ticks:return jobs,ticks
        except ValueError:continue
    return 0,0

def inspect(record):
    from api import api, ApiError
    path=record['created']
    if not re.fullmatch('/[a-fA-F0-9-]{20,64}',path):raise ValueError('Invalid machine ID')
    tag=record['tag']
    report=dict(tag=tag,cpu=0,jobs=0,ticks=0,elapsed=round(time.time()-record['at']))
    try:
        detail=api(path)
        report.update(phase=detail['status']['phase'],cpu=detail['vcpu'])
        executions=api(path+'/executions').get('items') or []
        for run in executions:
            if run['status']!='running' or not re.fullmatch('[a-zA-Z0-9_-]{1,160}',run['execution_id']):continue
            raw=api(path+'/executions/'+run['execution_id']+'/output').get('stdout','')
            jobs,ticks=counters(raw or '',tag)
            if jobs:report.update(jobs=jobs,ticks=ticks)
    except ApiError as e:report['phase']='HTTP '+str(e.args[0])
    except (OSError,KeyError,AttributeError,TypeError,ValueError) as e:report['phase']=type(e).__name__
    return report

def snapshot():
    active,removed,cost=ledger()
    print('Estimated USD %.3f'%cost,'deleted',removed,'open',len(active),flush=True)
    if '--local' in sys.argv:return
    if active:
        # Prompt once in the foreground before any read-only polling.
        import api
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        rows=list(pool.map(inspect,active))
    # A training job can finish while this slow account-wide read is running.
    current,removed,cost=ledger()
    still_open={r['tag'] for r in current}
    rows=[r for r in rows if r['tag'] in still_open]
    for r in rows:
        print('{tag:18} {phase:10} {cpu:2} {jobs:7} {ticks:9} {elapsed:4}s'.format(**r))
    totals={k:sum(r[k] for r in rows) for k in ('jobs','ticks','cpu')}
    print('In progress',totals,flush=True)
    report=dict(at=int(time.time()),estimate=round(cost,3),removed=removed,open=len(current),rows=rows,**totals)
    tmp=RUNS/'active.tmp'
    tmp.write_text(json.dumps(report))
    tmp.replace(RUNS/'active.json')

if __name__=='__main__':
    snapshot()
    if '--interactive' in sys.argv:
        while True:
            try:command=input('Enter for a fresh check, q to close: ')
            except EOFError:break
            if command=='q':break
            if not command:snapshot()
