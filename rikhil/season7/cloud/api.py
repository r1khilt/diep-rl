"""One local, authenticated client for the Dedalus Machines endpoint."""
import getpass
import http.client
import json
import os
import re
import random
import threading
import ssl
import sys
import time
import uuid
import warnings

class ApiError(Exception):
    pass

def hidden_key():
    if not sys.stdin.isatty():
        raise RuntimeError('Use an interactive terminal for hidden key input')
    with warnings.catch_warnings():
        warnings.simplefilter('error',getpass.GetPassWarning)
        value=getpass.getpass("Dedalus key (hidden) ")
    if not re.fullmatch(r'dsk-[a-f0-9-]{20,220}',value):
        raise ValueError('Invalid key format')
    return value

key=hidden_key()
# Several workers can be training at once. Limit network concurrency separately.
slots=threading.BoundedSemaphore(4)
context=ssl.create_default_context(cafile="/etc/ssl/cert.pem" if os.path.isfile("/etc/ssl/cert.pem") else None)


def api(path='',method='GET',payload=None,*,request_id=None):
    headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'}
    if method=='POST':headers['Idempotency-Key']=str(uuid.UUID(request_id) if request_id else uuid.uuid4())
    tries=5
    for attempt in range(tries):
        if attempt:time.sleep((2**(attempt-1))*random.uniform(1,1.8))
        conn=http.client.HTTPSConnection("dcs.dedaluslabs.ai",timeout=25,context=context)
        try:
            with slots:
                conn.request(method,'/v1/machines'+path,json.dumps(payload) if payload is not None else None,headers)
                resp=conn.getresponse()
                data=resp.read()
            if (resp.status>=500 or resp.status==429) and attempt<tries-1:continue
            try:body=json.loads(data) if data else {}
            except ValueError:raise ApiError(resp.status,'non-JSON response')
            if resp.status>=400:
                # Do not copy vendor request/response bodies into job logs.
                code=str(body.get('error_code','')) if isinstance(body,dict) else ''
                raise ApiError(resp.status,code if re.fullmatch('[A-Z0-9_]{1,90}',code) else 'API error')
            return body
        except (OSError,http.client.HTTPException):
            if attempt==tries-1:raise
        finally:conn.close()

if __name__=='__main__':
    result=api()
    print('Authenticated. Machine listing succeeded:',isinstance(result.get('items'),list))
