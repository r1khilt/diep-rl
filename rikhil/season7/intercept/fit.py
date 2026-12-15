"""Fit a reflected categorical forecaster on whole-start splits."""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import re
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

dtype = np.dtype([('x', 'i1', (36,)), ('offset','<i2'), ('scale','<u2'),
                  ('r','<u2'), ('base','<i2'), ('g','u1'), ('h','u1')])
signs = torch.tensor([1.,1.,1.,1.]+[1.,-1.]*16)
bins = torch.arange(-8.,9.)
class Model(nn.Module):
    def __init__(self):
        super().__init__()
        self.model = nn.Sequential(nn.Linear(36,48), nn.Tanh(), nn.Linear(48,32), nn.Tanh(), nn.Linear(32,17))
    def forward(self,x):
        return (self.model(x)+self.model(x*signs).flip(1))/2
    def export(self,temperature):
        return dict(temperature=temperature,layers=[dict(w=m.weight.detach().flatten().tolist(),
                    b=m.bias.detach().tolist()) for m in self.model if isinstance(m,nn.Linear)])

def load(c, source, files):
    signature = hashlib.sha256(b'{"bytes":46,"c":'+source.strip()+b'}').hexdigest()
    seen = set()
    groups = {k:[] for k in ('train','validation','calibration','test')}
    totals = dict(games=0,ticks=0,labels=0,eligible=0)
    for filename in files:
        part = json.loads(Path(filename).read_bytes())
        assert part['done'] and part['hash']==signature and part['bytes']==dtype.itemsize
        assert len(part['games'])==part['n']*2
        for i,g in enumerate(part['games']):
            j=part['start']+i//2
            assert 0<=j<c['starts'] and g['seed']==c['seed']+j and g['seat']==i%2
            assert (j,i%2) not in seen
            seen.add((j,i%2))
            assert g['condition']==c['modes'][j//len(c['train'])%len(c['modes'])]
            data = np.frombuffer(base64.b64decode(g['data'],validate=True),dtype=dtype)
            assert len(data)==g['n'] and np.all(data['scale']>0)
            assert np.all(np.abs(data['x'].astype(np.int16))<=120)
            group={5:'validation',6:'calibration',7:'test'}.get((j//16)%8,'train')
            groups[group].append(data)
            totals['games']+=1
            totals['ticks']+=g['ticks']
            totals['labels']+=len(data)
            totals['eligible']+=g['active']
    assert set(range(max(x[0] for x in seen)+1))==set(x[0] for x in seen)
    result={}
    for k,parts in groups.items():
        assert parts, 'Use at least 128 consecutive starts, including all held splits'
        data=np.concatenate(parts)
        def tensor(key,scale=1.):
            return torch.from_numpy(data[key].astype(np.float32))/scale
        x=tensor('x',60)
        obs=tensor('offset',16)
        scale=tensor('scale',256)
        y=(obs/scale).round().clamp(-8,8).long()+8
        assert len(y)
        result[k]=dict(x=x,y=y,obs=obs,scale=scale,base=tensor('base',8192),r=tensor('r',16),g=tensor('g'))
    return result,totals,signature

def ece(p,y):
    prob,guess=p.max(1)
    error=0.
    for i in range(10):
        mask=(prob>=.1*i)&(prob<.1*(i+1) if i<9 else prob<=1)
        if mask.any():
            error+=float(torch.abs(prob[mask].sum()-(guess[mask]==y[mask]).sum()))
    return error/len(y)

def score_forecast(logits,temperature,data,prior):
    y=data['y']
    p=(logits/temperature).softmax(1)
    def scoring(q):
        true=q.gather(1,y[:,None]).flatten()
        return dict(nll=float(-true.clamp_min(1e-8).log().mean()),
                    brier=float((1+q.square().sum(1)-2*true).mean()),
                    ece=ece(q,y))
    trial=[]
    # Isolate the forecast from the in-game defensive override, scoring the
    # same candidate bearings against the later observed transverse residual.
    shifts=torch.tensor([0.,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80])
    for i in range(0,len(y),2048):
        sl=slice(i,i+2048)
        r=data['r'][sl,None]
        threshold=torch.where(data['g'][sl,None]>0,44.,48.)
        scale=data['scale'][sl,None]
        angles=(shifts/r).clamp(-.32,.32)
        miss=((scale*bins)[:,None,:]*angles.cos()[:,:,None]-(r*angles.sin())[:,:,None]).abs()
        hit=torch.sigmoid((threshold[:,:,None]-miss)/8)
        expected=(hit*p[sl,None,:]).sum(2)
        best=angles.gather(1,expected.argmax(1)[:,None])
        candidates=torch.cat([best,angles[:,:1],data['base'][sl,None]],1)
        actual=(data['obs'][sl,None]*candidates.cos()-r*candidates.sin()).abs()
        actual=torch.where(candidates.cos()>0,actual,r)
        trial.append(torch.stack([actual,(actual<threshold).float(),(actual<24).float()],2))
    scores=torch.cat(trial).mean(0)
    check={k:dict(meanMiss=float(row[0]),overlap=float(row[1]),within24=float(row[2]))
           for k,row in zip(['learned','coast','pilot'],scores)}
    return dict(calibrated=scoring(p),raw=scoring(logits.softmax(1)),prior=scoring(prior.expand_as(p)),
                geometric=check,edgeFraction=float(((y==0)|(y==16)).float().mean()))

@torch.no_grad()
def predict(net,d):
    return torch.cat([net(x) for x in d['x'].split(8192)])

def fit(data,epochs,batch):
    train=data['train']
    network=Model()
    opt=torch.optim.AdamW(network.parameters(),lr=.005,weight_decay=.002)
    scheduler=torch.optim.lr_scheduler.CosineAnnealingLR(opt,epochs,eta_min=.00025)
    history=[]
    for e in range(epochs):
        network.train()
        order=torch.randperm(len(train['y']))
        for idx in order.split(batch):
            logits=network(train['x'][idx])
            loss=F.cross_entropy(logits,train['y'][idx],label_smoothing=.01)
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(network.parameters(),2.)
            opt.step()
        scheduler.step()
        network.eval()
        val=data['validation']
        nll=float(F.cross_entropy(predict(network,val),val['y']))
        if not history or nll<min(history):
            best={k:v.detach().clone() for k,v in network.state_dict().items()}
        history.append(nll)
    network.load_state_dict(best)
    v=data['calibration']
    unscaled=predict(network,v)
    temperatures=[i/40 for i in range(20,101)]
    temp=min(temperatures,key=lambda t:float(F.cross_entropy(unscaled/t,v['y'])))
    test=data['test']
    pred=predict(network,test)
    counts=train['y'].bincount(minlength=17).float()+1
    prior=(counts+counts.flip(0))/(2*counts.sum())
    return network.export(temp),dict(validation=history,best=1+history.index(min(history)),
        sizes={k:len(q['y']) for k,q in data.items()},temperature=temp,
        test=score_forecast(pred,temp,test,prior),
        reference=dict(x=(60*test['x'][0]).round().int().tolist(),p=(pred[0]/temp).softmax(0).tolist()))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('name')
    parser.add_argument('config')
    parser.add_argument('shards',nargs='+')
    parser.add_argument('--epochs',type=int,default=24)
    parser.add_argument('--batch',type=int,default=512)
    parser.add_argument('--threads',type=int,default=2)
    args=parser.parse_args()
    assert re.fullmatch('intercept-[a-z0-9-]+',args.name)
    assert 1<=args.threads<=16 and 1<=args.epochs<=100 and 1<=args.batch<=65536
    torch.set_num_threads(args.threads)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    source=Path(args.config).read_bytes()
    c=json.loads(source)
    assert c['version']==1 and 1180000000<=c['seed']<1188000000
    torch.manual_seed(c['seed'])
    data,usage,digest=load(c,source,args.shards)
    net,report=fit(data,args.epochs,args.batch)
    model={**c['pilot'],'intercept':dict(mode='learned',net=net)}
    out=dict(usage=usage,hash=digest,epochs=args.epochs,batch=args.batch,threads=args.threads,
             torch=torch.__version__,report=report,model=model)
    p=Path('runs/s7')/(args.name+'.json')
    p.with_suffix('.tmp').write_text(json.dumps(out,separators=(',',':'),allow_nan=False))
    p.with_suffix('.tmp').replace(p)
    print(usage,report['sizes'],report['best'],report['temperature'],report['test'])

if __name__=='__main__':
    main()
