"""Offline action values from randomized play, using only observed features."""
import os
for key in ('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS','VECLIB_MAXIMUM_THREADS'):
    os.environ[key]='1'
import numpy as np
import json, time
from pathlib import Path

log=Path('dashboard/s6-horizon.json')
report=json.loads(log.read_text())
assert len(report['history'])==48
report['fit']=[]
def publish(stage):
    report.update(stage=stage,updated=int(time.time()*1000))
    temp=log.with_suffix('.tmp')
    temp.write_text(json.dumps(report,separators=(',',':')))
    temp.replace(log)
publish('Fitting')
rows=[]
for b in range(48):
    for game in json.loads(Path(f'runs/horizon/{b}.json').read_text()):
        decisions=game['decisions']
        for i,r in enumerate(decisions):
            def future(ticks):
                end=next((v for v in decisions[i+1:] if v['t']>=r['t']+ticks),None)
                a,c=(end or game)['hp']
                return (a-c-r['hp'][0]+r['hp'][1])/138+(0 if end else 1.4*game['result'])
            rows.append((r['x'],r['a'],future(200),future(750),future(1500),b))
x,a,short,medium,long,b=map(np.asarray,zip(*rows))
train=np.where(b<42)[0]
valid=np.where(b>=42)[0]
mu=x[train].mean(0)
sd=np.maximum(.001,x[train].std(0))
x=np.clip((x-mu)/sd,-4,4).astype('float32')
def fit(seed,target):
    rng=np.random.default_rng(seed)
    dims=[24,64,32,7]
    params=[]
    for n,m in zip(dims,dims[1:]):
        params.extend([(rng.standard_normal((n,m))*np.sqrt(1/n)).astype('float32'),np.zeros(m,'float32')])
    moment=[np.zeros_like(v) for v in params]
    variance=[np.zeros_like(v) for v in params]
    def forward(batch):
        h=np.maximum(0,x[batch]@params[0]+params[1])
        j=np.maximum(0,h@params[2]+params[3])
        return h,j,j@params[4]+params[5]
    best=float('inf')
    steps=0
    for epoch in range(22):
        for batch in np.array_split(rng.permutation(train),128):
            steps+=1
            h,j,out=forward(batch)
            pos=np.arange(len(batch)),a[batch]
            dy=np.zeros_like(out)
            dy[pos]=np.clip(out[pos]-target[batch],-1.5,1.5)/len(batch)
            dj=(dy@params[4].T)*(j>0)
            dh=(dj@params[2].T)*(h>0)
            grads=[x[batch].T@dh,dh.sum(0),h.T@dj,dj.sum(0),j.T@dy,dy.sum(0)]
            for p,m,v,g in zip(params,moment,variance,grads):
                m*=.9
                m+=.1*g
                v*=.999
                v+=.001*g*g
                p-=.0015*np.sqrt(1-.999**steps)/(1-.9**steps)*m/(np.sqrt(v)+1e-8)
        val=forward(valid)[2][np.arange(len(valid)),a[valid]]
        loss=float(np.mean((val-target[valid])**2))
        if loss<best:
            best=loss
            keep=[p.copy() for p in params]
            at=epoch+1
        if epoch+1-at>=5: break
    report['fit'].append(dict(seed=seed,epoch=at,mse=best,constant=float(np.mean((target[valid]-target[train].mean())**2))))
    publish('Fitting')
    return [[p.tolist(),q.tolist()] for p,q in zip(keep[::2],keep[1::2])]
for name,y,num in [('long',.2*short+.45*medium+.35*long,5),('short',short,2)]:
    nets=[fit(1400+i,y) for i in range(num)]
    Path('runs/horizon/'+name+'.json').write_text(json.dumps(dict(mean=mu.tolist(),sd=sd.tolist(),nets=nets),separators=(',',':')))
publish('Models ready')
