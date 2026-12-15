"""File transfer, cost reporting and confirmed deletion for a project worker."""
import concurrent.futures as futures
import hashlib
import json
import re
from pathlib import Path
import threading
import time

start=time.monotonic()
lock=threading.Lock()
def log(tag,*args):
    with lock:print('%4.2f'%(time.monotonic()-start),tag,*args,flush=True)
def ledger(tag,record):
    with lock,open('costs.jsonl','a') as f:
        f.write(json.dumps(dict(dict(tag=tag,at=time.time()),**record))+'\n')
def wait_destroy(path,name):
    from api import api,ApiError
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
    from api import api,ApiError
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
        # STOP prevents new work. Never interrupt an in-flight trainer here.
        r=api(ep)
    output=api(ep+'/output')
    if r.get('exit_code')!=0:
        log(name,'exit',r['status'],r.get('exit_code'),r.get('error_code'),output.get('stderr','')[-850:],output.get('stdout','')[:200])
        raise RuntimeError('nonzero exit')
    if output.get('stdout_truncated') and timeout<=60:raise RuntimeError('truncated output')
    return output.get('stdout','')
def collect(path,name,work='/var/tmp/work'):
    from api import ApiError
    if not re.fullmatch('[a-z0-9][a-z0-9_-]{0,89}',name):raise ValueError('Invalid output name')
    if work not in ('/tmp/work','/var/tmp/work'):raise ValueError('Unexpected worker directory')
    remote=work+'/'+name+'.b64'
    meta=execute(path,'cd '+work+' && gzip -cn runs/s7/'+name+'.json | base64 -w0 >'+remote+
                 ' && wc -c <'+remote+' && sha256sum '+remote,'',30,name).split()
    size=int(meta[0])
    if not 1<=size<=64000000 or not re.fullmatch('[a-f0-9]{64}',meta[1]):raise ValueError('Unexpected result metadata')
    digest=meta[1]
    cache=Path('transfers')/name/digest
    cache.mkdir(parents=True,exist_ok=True)
    log(name,'transfer',size,'bytes',sum(1 for _ in cache.glob('*.b64')),'cached chunks')
    def fetch(i):
        expected=min(44000,size-i)
        chunk=cache/(str(i)+'.b64')
        if chunk.is_file() and chunk.stat().st_size==expected:return chunk.read_text()
        for attempt in range(3):
            try:
                part=execute(path,'dd if='+remote+' bs=44000 count=1 skip='+str(i//44000)+' 2>/dev/null','',30,name)
                if len(part)==expected:
                    tmp=chunk.with_suffix('.part')
                    tmp.write_text(part)
                    tmp.replace(chunk)
                    return part
            except (ApiError,OSError,RuntimeError):
                if attempt==2:raise
            time.sleep(2+attempt)
        raise RuntimeError('Missing output chunk')
    # Share at most three concurrent reads per VM. Reassemble in order.
    with futures.ThreadPoolExecutor(max_workers=3) as pool:
        encoded=''.join(pool.map(fetch,range(0,size,44000)))
    if len(encoded)!=size or hashlib.sha256(encoded.encode()).hexdigest()!=digest:
        for chunk in cache.glob('*.b64'):chunk.unlink()
        raise RuntimeError('incomplete file transfer')
    return encoded
