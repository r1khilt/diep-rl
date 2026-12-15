"""Bounded, disposable CPU workers for a single offline training batch."""
import base64, concurrent.futures as futures, gzip, io, json, os, re, sys, tarfile, threading, time
from pathlib import Path
from budget import check_limit, hourly, reservation

os.chdir(Path(__file__).resolve().parents[2]/"runs/s7")
start=time.monotonic()
lock=threading.Lock()
if len(sys.argv)<2 or not re.fullmatch('[a-zA-Z0-9_-]+[.]json',sys.argv[1]):raise ValueError('Expected a plan under runs/s7/')
plan=Path(sys.argv[1])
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
    'venture/train','venture/evaluate','polar/bench'}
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
def log(tag,*args):
    with lock:print('%4.2f'%(time.monotonic()-start),tag,*args,flush=True)
def ledger(tag,record):
    with lock,open('costs.jsonl','a') as f:
        f.write(json.dumps(dict(tag=tag,at=time.time(),**record))+'\n')
def wait_destroy(path,name):
    for _ in range(4):
        try:
            api(path,'DELETE')
            for _ in range(25):
                if api(path)['status']['phase']=='destroyed':return True
                time.sleep(1)
        except ApiError as e:
            if e.args[0] in [404,410]:return True
            log(name,'DELETE',str(e)[:175])
        except Exception as e:log(name,'cleanup',type(e).__name__)
        time.sleep(2)
    return False
def execute(path,command,stdin,timeout,name):
    ep=path+'/executions'
    try:r=api(ep,'POST',{'command':['sh','-c',command],'stdin':stdin,'timeout_ms':timeout*1000})
    except ApiError as e:
        if timeout<1500 or e.args[0] not in (400,422):raise
        timeout=1450
        log(name,'shorter timeout',str(e)[:180])
        command=command.replace('S4_DEDICATED=1','S7_SECONDS=1200 S4_DEDICATED=1')
        r=api(ep,'POST',{'command':['sh','-c',command],'stdin':stdin,'timeout_ms':timeout*1000})
    ep+='/'+r['execution_id']
    began=time.monotonic()
    while r['status'] in ('queued','running','wake_in_progress') and time.monotonic()-began<timeout+15:
        time.sleep(1 if time.monotonic()-began<8 or timeout<60 else 16)
        if Path('STOP').exists() and timeout>60:raise RuntimeError('stopped')
        r=api(ep)
    output=api(ep+'/output')
    if r.get('exit_code')!=0:
        log(name,'exit',r['status'],r.get('exit_code'),r.get('error_code'),output.get('stderr','')[-850:],output.get('stdout','')[:200])
        raise RuntimeError('nonzero exit')
    if output.get('stdout_truncated') and timeout<=60:raise RuntimeError('truncated output')
    return output.get('stdout','')
install="""set -eu
cd /tmp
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
def collect(path,name):
    size=int(execute(path,'cd /tmp/work && gzip -c runs/s7/'+name+'.json | base64 -w0 >/tmp/'+name+'.b64 && wc -c </tmp/'+name+'.b64','',30,name))
    if not 1<=size<=64000000:raise ValueError('Unexpected result size')
    def fetch(i):
        expected=min(44000,size-i)
        for attempt in range(3):
            try:
                part=execute(path,'dd if=/tmp/'+name+'.b64 bs=44000 count=1 skip='+str(i//44000)+' 2>/dev/null','',30,name)
                if len(part)==expected:return part
            except (ApiError,OSError,RuntimeError):
                if attempt==2:raise
            time.sleep(2+attempt)
        raise RuntimeError('Missing output chunk')
    # Share at most three concurrent reads per VM. Reassemble in order.
    with futures.ThreadPoolExecutor(max_workers=3) as pool:
        encoded=''.join(pool.map(fetch,range(0,size,44000)))
    if len(encoded)!=size:raise RuntimeError('incomplete file transfer')
    return encoded
# A full account returns 409. Only one thread attempts new allocations
# at a time, so we can back off without building a storm of requests.
alloc=threading.Lock()
def allocate(item,vcpu,gib):
    name=item['name']
    until=start+min(7200,spec.get('queue_seconds',3600))
    choices=[c for c in (16,15,14,12,10,8,4) if c<=vcpu]
    with alloc:
        while choices and time.monotonic()<until and not Path('STOP').exists():
            cores=choices[0]
            try:
                r=api('','POST',{'vcpu':cores,'memory_mib':1024*gib,'storage_gib':4,'autosleep':'120s'})
                return r,cores,gib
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
def machine(item):
    name=item['name']
    args=item['args']
    entry=item.get('entry',spec.get('entry','search'))
    vcpu=int(spec.get('cpu',16))
    gib=int(spec.get('gib',6))
    ticket=allocate(item,vcpu,gib)
    if not ticket:return False
    r,vcpu,gib=ticket
    began=time.monotonic()
    path='/'+r['machine_id']
    success=False
    started=False
    try:
        log(name,'created',vcpu,'cores')
        ledger(name,dict(created=path,cpu=vcpu,gib=gib))
        for _ in range(145):
            if Path('STOP').exists():raise RuntimeError('stopped')
            detail=api(path)
            if detail['status']['phase']=='running':break
            time.sleep(1)
        else:raise RuntimeError('startup timeout')
        actual=api(path)
        vcpu=int(actual['vcpu'])
        gib=actual['memory_mib']/1024
        api(path+'/autoresizing','PATCH',{'cpu':'off','memory':'off'})
        try:out=execute(path,install,payload,110,name)
        except ApiError as e:
            if e.args[0] not in (400,413,422):raise
            log(name,'splitting input',e.args[0])
            for off in range(0,len(payload),500000):
                execute(path,'cat >> /tmp/offline.b64',payload[off:off+500000],15,name)
            out=execute(path,install.replace('base64 -d |','base64 -d /tmp/offline.b64 |'),'',100,name)
        log(name,'ready',out.strip().replace('\n',' '))
        timeout=min(4500,spec.get('timeout',900))
        if entry=='memory/train':
            setup=(Path(__file__).resolve().parent/'torch.sh').read_text()
            log(name,'training environment',execute(path,setup,'',270,name).strip()[-200:])
            command='cd /tmp/work && PATH=/tmp/work:$PATH S4_DEDICATED=1 .env/bin/python -B season7/memory/train.py %s %s --workers %d --threads 2 --seconds %d'%(name,args,vcpu,max(10,timeout-70))
        else:
            prefix='S7_SECONDS=%d '%max(10,timeout-280) if entry=='venture/train' else ''
            command='cd /tmp/work && %sS4_DEDICATED=1 S4_MAX_WORKERS=%d ./node season7/%s.js %s %s'%(prefix,vcpu,entry,name,args)
        started=True
        out=execute(path,command,'',timeout,name)
        log(name,'end',out.strip().splitlines()[-1][:360] if out.strip() else 'ok')
        encoded=collect(path,name)
        results=json.loads(gzip.decompress(base64.b64decode(encoded)))
        if not results['usage']['jobs']>0:raise ValueError('Empty run')
        tmp=Path(name+'.part')
        tmp.write_text(json.dumps(results,separators=(',',':')))
        tmp.replace(name+'.json')
        log(name,results['usage'])
        success=True
    except Exception as e:
        log(name,'error',type(e).__name__,str(e)[:240])
        try:
            if not started:raise RuntimeError('training did not start')
            raw=gzip.decompress(base64.b64decode(collect(path,name)))
            if json.loads(raw)['usage']['jobs']>0:
                Path(name+'-partial.json').write_bytes(raw)
                log(name,'saved partial checkpoint')
        except Exception:pass
    finally:
        gone=wait_destroy(path,name)
        elapsed=time.monotonic()-began
        estimate=hourly(vcpu,gib)*(elapsed+1)/3600
        log(name,'confirmed deleted' if gone else 'CHECK CLEANUP in costs.jsonl','$%.5f'%estimate)
        ledger(name,dict(removed=path if gone else None,elapsed=elapsed,estimate=estimate,completed=success))
    return success and gone
cap,_=check_limit(spec)
log('fleet','bytes',len(payload),'planned estimate',round(cap,3))
if sys.argv[2:]==['--check']:sys.exit(0)
if sys.argv[2:]:raise ValueError('Unknown arguments')
if Path('STOP').exists():raise RuntimeError('Stopped locally')
from api import api,ApiError
with reservation(Path.cwd(),spec):
    with futures.ThreadPoolExecutor(max_workers=spec.get('parallel',8)) as pool:
        pending=[pool.submit(machine,item) for item in spec['jobs']]
        ok=[future.result() if not future.exception() else False for future in pending]
print('completed',sum(ok),'of',len(ok))
sys.exit(int(not all(ok)))
