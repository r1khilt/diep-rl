"""Reconcile a failed cleanup after an interrupted machine setup.

Normal recovery requires a trainer command. This separate path only accepts
a documented failure before training and an empty or install-only history.
"""
import argparse
import fcntl
import json
import os
import time
from budget import history,hourly
from launch import install
from recover import ROOT,executions,selected
from transport import ledger,log,wait_destroy


def documented(root,tag):
    row,=selected(history(root)[0],[tag])
    if row.get('work')!='/var/tmp/work' or row.get('disk')!=4:
        raise ValueError('Expected current launcher configuration')
    records=[json.loads(line) for line in (root/'costs.jsonl').read_text().splitlines() if line]
    events=[e for e in records if e.get('cleanup_pending')==row['created']]
    if len(events)!=1 or events[0].get('tag')!=tag or events[0].get('completed') is not False:
        raise ValueError('No unique failed cleanup receipt')
    if not row['at']<=events[0]['at']<=time.time()+1:
        raise ValueError('Invalid receipt timestamp')
    return row


def verify(row,detail,items):
    if (detail['machine_id']!=row['created'][1:] or detail['vcpu']!=row['cpu']
        or detail['memory_mib']!=1024*row['gib'] or detail['storage_gib']!=row['disk']):
        raise ValueError('Machine identity or configuration changed')
    if detail['status']['phase'] not in {'running','sleeping','stopped','suspended'}:
        raise ValueError('Unexpected machine state')
    allowed={install,'cat >> /var/tmp/offline.b64',
             install.replace('base64 -d |','base64 -d /var/tmp/offline.b64 |')}
    for item in items:
        command=item['command']
        if item['machine_id']!=detail['machine_id'] or item['status'] not in {'succeeded','failed'}:
            raise ValueError('Unknown or unfinished execution')
        if (not isinstance(command,list) or len(command)!=3 or command[:2]!=['sh','-c']
            or not isinstance(command[2],str) or command[2] not in allowed):
            raise ValueError('Execution beyond setup, keep worker for recovery')


def reconcile(root,row,api,api_error,destroy):
    path,tag=row['created'],row['tag']
    try:
        detail=api(path)
    except api_error as exc:
        if exc.args[0] not in (404,410):raise
        detail=None
    if detail is not None:
        if detail['machine_id']!=path[1:]:raise ValueError('Machine ID mismatch')
        if detail['status']['phase']!='destroyed':
            items=executions(api,path)
            verify(row,detail,items)
            if documented(root,tag)!=row:raise ValueError('Ownership changed')
            log(tag,'verified setup only',len(items),'executions')
            if not destroy(path,tag):return False
    if documented(root,tag)!=row:raise ValueError('Already reconciled')
    elapsed=max(0,time.time()-row['at'])
    estimate=hourly(row['cpu'],row['gib'])*(1+elapsed)/3600
    ledger(tag,dict(removed=path,elapsed=elapsed,estimate=estimate,completed=False,unstarted=True))
    log(tag,'confirmed removed','$%.5f'%estimate)
    return True


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tag')
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    os.chdir(ROOT)
    row=documented(ROOT,args.tag)
    with open('recover-'+args.tag+'.lock','a') as guard:
        fcntl.flock(guard,fcntl.LOCK_EX|fcntl.LOCK_NB)
        if row!=documented(ROOT,args.tag):raise ValueError('Record changed')
        log(args.tag,'failed setup cleanup receipt located')
        if not args.apply:return
        from api import api,ApiError
        if not reconcile(ROOT,row,api,ApiError,wait_destroy):raise SystemExit(1)

if __name__=='__main__':main()
