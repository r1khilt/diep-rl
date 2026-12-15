"""Bounded, disposable CPU workers for a single offline training batch."""
import base64, concurrent.futures as futures, gzip, io, json, os, re, sys, tarfile, threading, time, uuid
from pathlib import Path
from collections import deque
from contextlib import ExitStack
from recover import persist, recover
from budget import check_limit, hourly, reservation, fleet_gate, fits, history, MAX_MACHINES

from transport import collect,execute,ledger,log,wait_destroy

start=time.monotonic()

def prepare(filename):
    if not re.fullmatch('[a-zA-Z0-9_-]+[.]json',filename):raise ValueError('Expected a plan under runs/s7/')
    plan=Path(filename)
    if plan.is_symlink():raise ValueError('Use a regular local plan')
    spec=json.loads(plan.read_text())
    if set(spec)-{'pack','cpu','gib','timeout','parallel','queue_seconds','jobs','entry','max_usd','project_max_usd'}:
        raise ValueError('Unknown plan key')
    folder=Path(spec['pack'])
    if not (re.fullmatch('cloud[0-9a-z_-]+',str(folder)) and folder.is_dir() and not folder.is_symlink()):
        raise ValueError('Expected a package made by pack.js')
    if not 1<=len(spec['jobs'])<=80 or len({j['name'] for j in spec['jobs']})!=len(spec['jobs']):
        raise ValueError('Use 1 to 80 jobs with unique names')
    for param,lo,hi in [('cpu',4,16),('gib',4,16),('timeout',90,4500),('parallel',1,20),('queue_seconds',1,7200)]:
        if param not in spec and param not in ['cpu','gib']:continue
        if type(spec[param]) is not int or not lo<=spec[param]<=hi:raise ValueError('Invalid '+param)
    entries={'search','polish','train','cross','bracket','flock/train','striker/train','oracle/train',
        'student/train','citadel/train','vtrace/train','crush/train','sight/train','memory/control','memory/train','exploiters/train','exploiters/special','phase/search','duelist/train','formation/train','typhoon/train','ripple/train','distill/shard','harbor/cloud','quay/cloud','parallax/shard','veto/train','regret/train','wild/train','transfer/stress-run',
        'contrast/shard','quay/balanced','undertow/train','final/run','regret/evaluate','duelist/evaluate','parallax/evaluate','contrast/evaluate',
        'cohort/train','current/train','current/evaluate','breakwater/train','throughput/cloud','intercept/shard','intercept/evaluate',
        'contact/shard','contact/evaluate','drift/train','response/evaluate','orbitals/shard','orbitals/evaluate','squint/shard',
        'venture/train','venture/evaluate','polar/bench','cascade/shard','cascade/evaluate','posterior/scale','sonar/shard','compassaim/shard','helixmove/shard',
        'sextant/shard','gust/shard'}
    for item in spec['jobs']:
        if set(item)-{'name','args','entry'}:raise ValueError('Unknown job key')
        name=item['name']
        entry=item.get('entry',spec.get('entry','search'))
        if not re.fullmatch('[a-z0-9][a-z0-9_-]{0,89}',name) or Path(name+'.json').exists():raise ValueError('Use a new, plain output name')
        ext='.py' if entry=='memory/train' else '.js'
        if entry not in entries or not (folder/'season7'/(entry+ext)).is_file():raise ValueError('Missing or unsupported trainer')
        args=item['args']
        if len(args)>512 or not re.fullmatch(r'[0-9a-zA-Z_., /-]*',args) or '..' in args or 'dsk-' in args.lower():raise ValueError('Invalid training arguments')
        if entry=='memory/train' and not re.fullmatch(r'(mlp|attention|gru|both|depth) --config (runs/s7|season7/recipes)/[a-z0-9_-]+[.]json',args):
            raise ValueError('Invalid recurrent training recipe')
        for word in args.split():
            if word.startswith('/') or (word.endswith('.json') and not (folder/word).is_file()):raise ValueError('Missing input file')
        if entry=='final/run' and not re.fullmatch(r'runs/s7/final-[a-z0-9_-]+[.]json [0-9]+ [a-f0-9]{64}',args):
            raise ValueError('Expected a pinned final packet')
    buffer=io.BytesIO()
    with tarfile.open(mode='w:gz',fileobj=buffer) as t:
        for p in sorted(folder.rglob('*')):
            if p.is_symlink():raise ValueError('Unexpected symlink')
            if any(v.startswith('.') and v!='.DS_Store' for v in p.relative_to(folder).parts):
                raise ValueError('Unexpected hidden package entry')
            if re.search(r'(^|/)(population|blind|danny)(/|$)',p.as_posix(),re.I):
                raise ValueError('Excluded package path')
            if p.is_file() and p.name!='.DS_Store' and not p.name.startswith('.'):
                if p.relative_to(folder).parts[0] not in {'season2','season3','season4','season5','season6','season7','sim','duel','versus','models','diepcustom','node_modules','runs','package.json'}:
                    raise ValueError('File outside training package')
                if 'runs' in p.parts and not re.fullmatch(r'runs/s7/[a-zA-Z0-9_-]+[.]json',p.relative_to(folder).as_posix()):
                    raise ValueError('Unexpected run file')
                if p.suffix=='.py' and p.relative_to(folder).as_posix() not in ('season7/memory/train.py','season7/memory/model.py'):
                    raise ValueError('Unexpected Python file')
                if p.suffix not in ('.py','.js','.json','.ts','.cjs','.md','') and 'node_modules' not in p.parts:raise ValueError('Unexpected package file')
                if re.search(rb'dsk-[a-f0-9]{16,}|ghp_[a-z0-9]{30,}|-----BEGIN [^\n]*PRIVATE KEY',p.read_bytes(),re.I):raise ValueError('Refusing credential-like data')
                t.add(p,p.relative_to(folder))
    payload=base64.b64encode(buffer.getvalue()).decode()
    cap,_=check_limit(spec)
    log(filename,'bytes',len(payload),'planned estimate',round(cap,3))
    return spec,payload

install="""set -eu
cd /var/tmp
mkdir work
cd work
base64 -d | tar xzf -
case "$(uname -m)" in
 x86_64) arch=x64 ;;
 aarch64) arch=arm64 ;;
 *) exit 2 ;;
esac
name=node-v26.5.0-linux-$arch
url=https://nodejs.org/dist/v26.5.0
curl -fsSL --retry 2 --max-time 12 "$url/SHASUMS256.txt" -o sums
curl -fsSL --retry 2 --max-time 40 "$url/$name.tar.gz" -o "$name.tar.gz"
grep " $name.tar.gz$" sums | sha256sum -c -
tar xzf "$name.tar.gz" "$name/bin/node"
ln -s "$name/bin/node" node
./node -v
nproc
"""
# A full account returns 409. Only one thread attempts new allocations
# at a time, so we can back off without building a storm of requests.
alloc=threading.Lock()
def request_machine(item,cores,gib,spec):
    root=Path.cwd()
    with fleet_gate(root):
        pending=root/'pending-machine.json'
        if pending.exists():raise RuntimeError('Reconcile pending-machine.json before allocating')
        if (root/'STOP').exists() or not fits(history(root)[0],cores,gib):return None
        name=item['name']
        payload=dict(vcpu=cores,memory_mib=1024*gib,storage_gib=4,autosleep='120s')
        request_id=str(uuid.uuid4())
        entry=item.get('entry',spec.get('entry','search'))
        meta=dict(cpu=cores,gib=gib,disk=4,pack=spec['pack'],entry=entry,work='/var/tmp/work')
        with pending.open('x') as f:
            json.dump(dict(tag=name,request_id=request_id,at=time.time(),payload=payload,meta=meta),f)
            f.flush()
            os.fsync(f.fileno())
        try:
            r=api('','POST',payload,request_id=request_id)
        except ApiError as e:
            if e.args[0] in (400,401,403,409,422,429):pending.unlink()
            # A lost create reply may still represent a paid machine. Keep
            # the idempotency key and block further allocations in that case.
            raise
        path='/'+str(uuid.UUID(r['machine_id']))
        ledger(name,dict(created=path,**meta))
        pending.unlink()
        return r,cores,gib

def allocate(item,vcpu,gib,spec):
    name=item['name']
    until=start+min(7200,spec.get('queue_seconds',3600))
    choices=[c for c in (16,15,14,12,10,8,4) if c<=vcpu]
    with alloc:
        while choices and time.monotonic()<until and not Path('STOP').exists():
            cores=choices[0]
            try:
                result=request_machine(item,cores,gib,spec)
                if result:return result
                time.sleep(6)
            except ApiError as e:
                code=str(e)
                if 'MACHINE_QUOTA_EXCEEDED' in code or e.args[0]==429:
                    time.sleep(24)
                elif e.args[0] in [400,403,409,422] and len(choices)>1:
                    log(name,'size request',cores,code[:200])
                    choices.pop(0)
                else:
                    log(name,'allocation failed',code[:200])
                    return None
    return None

def machine(item,spec,payload,*,retry_pending=False):
    name=item['name']
    args=item['args']
    entry=item.get('entry',spec.get('entry','search'))
    vcpu=int(spec.get('cpu',16))
    gib=int(spec.get('gib',6))
    elapsed_before=0
    if retry_pending:
        from pending import retry
        ticket,elapsed_before=retry(api,item,spec)
    else:ticket=allocate(item,vcpu,gib,spec)
    if not ticket:return False
    r,vcpu,gib=ticket
    began=time.monotonic()-elapsed_before
    path='/'+r['machine_id']
    success=False
    started=False
    try:
        log(name,'created',vcpu,'cores')
        for _ in range(145):
            if Path('STOP').exists():raise RuntimeError('stopped')
            detail=api(path)
            if detail['status']['phase']=='running':break
            time.sleep(1)
        else:raise RuntimeError('startup timeout')
        actual=api(path)
        if (actual['vcpu'],actual['memory_mib'],actual.get('storage_gib',4))!=(vcpu,1024*gib,4):
            raise ValueError('Unexpected worker size')
        vcpu=int(actual['vcpu'])
        gib=actual['memory_mib']/1024
        api(path+'/autoresizing','PATCH',{'cpu':'off','memory':'off'})
        try:out=execute(path,install,payload,110,name)
        except ApiError as e:
            if e.args[0] not in (400,413,422):raise
            log(name,'splitting input',e.args[0])
            for off in range(0,len(payload),500000):
                execute(path,'cat >> /var/tmp/offline.b64',payload[off:off+500000],15,name)
            out=execute(path,install.replace('base64 -d |','base64 -d /var/tmp/offline.b64 |'),'',100,name)
        log(name,'ready',out.strip().replace('\n',' '))
        timeout=min(4500,spec.get('timeout',900))
        if entry=='memory/train':
            setup=(Path(__file__).resolve().parent/'torch.sh').read_text()
            log(name,'training environment',execute(path,setup,'',270,name).strip()[-200:])
            command='cd /var/tmp/work && PATH=/var/tmp/work:$PATH S4_DEDICATED=1 .env/bin/python -B season7/memory/train.py %s %s --workers %d --threads 2 --seconds %d'%(name,args,vcpu,max(10,timeout-70))
        else:
            prefix='S7_SECONDS=%d '%max(10,timeout-280) if entry=='venture/train' else ''
            command='cd /var/tmp/work && %sS4_DEDICATED=1 S4_MAX_WORKERS=%d ./node season7/%s.js %s %s'%(prefix,vcpu,entry,name,args)
        started=True
        out=execute(path,command,'',timeout,name)
        log(name,'end',out.strip().splitlines()[-1][:360] if out.strip() else 'ok')
        encoded=collect(path,name)
        raw=gzip.decompress(base64.b64decode(encoded,validate=True))
        success,target,usage=persist(Path.cwd(),name,raw,True)
        log(name,'saved',target.name,usage['jobs'],usage['ticks'])
    except Exception as e:
        log(name,'error',type(e).__name__,str(e)[:240])
        if started:
            # A failed poll does not tell us that the trainer has stopped.
            # Reconnect to the matching execution, wait and verify its output.
            # If any check fails, leave the VM and its ledger entry intact.
            rows=history(Path.cwd())[0]
            row,=[r for r in rows if r['created']==path and r['tag']==name]
            if recover(row):
                return Path(name+'.json').is_file()
            log(name,'recovery pending; keep VM until verified')
            return False
    # We reach deletion only before a trainer starts or after persist()
    # has read back the complete local file. All other paths return above.
    gone=wait_destroy(path,name)
    elapsed=time.monotonic()-began
    estimate=hourly(vcpu,gib)*(elapsed+1)/3600
    log(name,'confirmed deleted' if gone else 'CHECK CLEANUP in costs.jsonl','$%.5f'%estimate)
    if gone:
        ledger(name,dict(removed=path,elapsed=elapsed,estimate=estimate,completed=success))
    else:
        # history() accrues the full open interval until a confirmed deletion.
        ledger(name,dict(cleanup_pending=path,elapsed=elapsed,completed=success))
    return success and gone
def dispatch(plans,worker=machine):
    # Round-robin across plans while respecting each individual concurrency cap.
    queues=[deque(spec['jobs']) for spec,_ in plans]
    active=[0]*len(plans)
    pending={}
    done=[]
    with futures.ThreadPoolExecutor(max_workers=MAX_MACHINES) as pool:
        while any(queues) or pending:
            while len(pending)<MAX_MACHINES:
                before=len(pending)
                for i,(spec,package) in enumerate(plans):
                    if not queues[i] or active[i]>=spec.get('parallel',8):continue
                    item=queues[i].popleft()
                    pending[pool.submit(worker,item,spec,package)]=i
                    active[i]+=1
                    if len(pending)>=MAX_MACHINES:break
                if len(pending)==before:break
            if not pending:break
            completed,_=futures.wait(pending,return_when=futures.FIRST_COMPLETED)
            for task in completed:
                active[pending.pop(task)]-=1
                if task.exception():log('worker','failed',type(task.exception()).__name__)
                done.append(False if task.exception() else task.result())
    return done

def main():
    global api,ApiError
    os.chdir(Path(__file__).resolve().parents[2]/'runs/s7')
    args=sys.argv[1:]
    retry_pending=args[:1]==['--retry-pending']
    if retry_pending:args=args[1:]
    check=args[-1:]==['--check']
    if check:args=args[:-1]
    if not 1<=len(args)<=20:raise ValueError('Expected 1 to 20 plans')
    plans=[prepare(name) for name in args]
    names=[j['name'] for spec,_ in plans for j in spec['jobs']]
    if len(set(names))!=len(names):raise ValueError('Duplicate output across plans')
    if retry_pending and len(names)!=1:raise ValueError('Retry one pending request at a time')
    total=sum(check_limit(s)[0] for s,_ in plans)
    if total>min(250,*[check_limit(s)[1] for s,_ in plans]):
        raise ValueError('Combined estimate exceeds limit')
    log('fleet',len(names),'jobs, estimated maximum under plan timing',round(total,3))
    if check:return
    if Path('STOP').exists():raise RuntimeError('Stopped locally')
    from api import api,ApiError
    with ExitStack() as stack:
        for spec,_ in plans:stack.enter_context(reservation(Path.cwd(),spec,retry_pending=retry_pending))
        if retry_pending:
            spec,payload=plans[0]
            ok=[machine(spec['jobs'][0],spec,payload,retry_pending=True)]
        else:ok=dispatch(plans)
    print('completed',sum(ok),'of',len(names))
    sys.exit(int(not (all(ok) and len(ok)==len(names))))
if __name__=='__main__':main()
