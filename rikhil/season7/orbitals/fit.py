"""Supervised aggregation of camera-only motion labels under successive policies."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

dtype=np.dtype([('x','i1',(56,)),('action','i1'),('intended','i1'),('delta','i1'),
                ('offset','<i2'),('scale','<u2'),('r','<u2'),('base','<i2'),('g','u1'),('h','u1')])
signs=torch.tensor([1.,1.,1.,1.]+[1.,-1.]*26)
names=['train']*5+['validation','calibration','test']

def load(config,paths):
    original=Path(config).read_bytes().strip()
    c=json.loads(original)
    assert c['version']==1 and c['wave'] in (1,2) and 1270000000<=c['seed']<1275000000
    assert dtype.itemsize==69 and c['size'] in ('pilot','full')
    digest=hashlib.sha256(b'{"bytes":69,"c":'+original+b'}').hexdigest()
    parts={}
    for path in paths:
        packet=json.loads(Path(path).read_bytes())
        assert packet['done'] and packet['bytes']==69 and packet['hash']==digest
        start=packet['start']
        assert start not in parts and len(packet['games'])==packet['n']*2
        parts[start]=packet
    groups={k:[] for k in names}
    usage=dict(n=0,ticks=0,eligible=0,randomized=0,changed=0,labels=0,
               perturbedLabels=0,hash=digest)
    for start,packet in sorted(parts.items()):
        assert start==usage['n']
        usage['n']+=packet['n']
        assert usage['n']<=c['starts']
        for i,g in enumerate(packet['games']):
            j=start+i//2
            kind=names[(j//16)%8]
            assert g['seat']==i%2 and g['seed']==c['seed']+j and g['condition']==c['modes'][(j//4)%4]
            assert g['varied']==(kind=='train' and (j+j//4+j//16)%2==0)
            rows=np.frombuffer(base64.b64decode(g.pop('data'),validate=True),dtype=dtype)
            assert len(rows)==g['n'] and len(rows)<=g['active'] and np.all(rows['scale']>0)
            assert np.all(np.isin(rows['delta'],[-64,-32,0,32,64]))
            assert np.max(np.abs(rows['x'].astype('i2')),initial=0)<=120
            if not g['varied']:
                assert g['randomized']==0 and not np.any(rows['delta'])
                if c['wave']==1:
                    assert g['changed']==0 and not np.any(rows['action'])
            groups[kind].append(rows)
            usage['labels']+=len(rows)
            usage['eligible']+=g['active']
            usage['perturbedLabels']+=int(np.count_nonzero(rows['delta']))
            for key in ['ticks','randomized','changed']:
                usage[key]+=g[key]
    assert usage['n']>0 and usage['n']%128==0
    return c,usage,{k:np.concatenate(v) for k,v in groups.items()}

def trained(net):
    layers=[]
    for i,q in enumerate(net['layers']):
        b=torch.tensor(q['b'],dtype=torch.float32)
        w=torch.tensor(q['w'],dtype=torch.float32).reshape(len(b),-1)
        layers.append((w,b))
    def branch(x):
        for k,(w,b) in enumerate(layers):
            x=F.linear(x,w,b)
            if k<2:x=torch.tanh(x)
        return x
    def run(x):
        a=branch(x[:,:36])
        b=branch(x[:,:36]*signs[:36])
        return F.log_softmax((a+b.flip(1))/(2*net['temperature']),1).clamp(min=-18.42068)
    return run

def prepare(rows,pilot):
    x=torch.from_numpy(rows['x'].copy())
    def read(k,d):
        return torch.from_numpy(rows[k].astype(np.float32))/d
    scale=read('scale',256)
    obs=read('offset',16)
    y=(obs/scale).round().clamp(-8,8).long()+8
    with torch.no_grad():
        prior=torch.cat([pilot(chunk.float()/60) for chunk in x.split(8192)])
    return dict(x=x,y=y,prior=prior,a=read('action',120),scale=scale,
                offset=obs,r=read('r',16),g=read('g',1))

class Model(nn.Module):
    def __init__(self,static):
        super().__init__()
        self.layers=nn.Sequential(nn.Linear(56,64),nn.Tanh(),nn.Linear(64,32),nn.Tanh(),nn.Linear(32,51))
        nn.init.zeros_(self.layers[-1].weight)
        nn.init.zeros_(self.layers[-1].bias)
        if static:
            with torch.no_grad():self.layers[0].weight[:,36:]=0.
        self.static=static
    def forward(self,x,a,prior):
        x=x.float()/60
        if self.static:x[:,36:]=0.
        real=self.layers(x).view(-1,3,17)
        mirror=self.layers(x*signs).view(-1,3,17).flip(2)
        shift=(real[:,0]+mirror[:,0])/2
        if self.static:return prior+shift
        slope=.6*torch.tanh((real[:,1]-mirror[:,1])/2)
        curve=.6*torch.tanh((real[:,2]+mirror[:,2])/2)
        return prior+shift+a[:,None]*(slope+a[:,None]*curve)
    def export(self,temp):
        return dict(layers=[dict(w=m.weight.detach().flatten().tolist(),b=m.bias.detach().tolist())
                    for m in self.layers if isinstance(m,nn.Linear)],temperature=temp)

@torch.no_grad()
def predict(model,d,zero=False):
    out=[]
    for i in range(0,len(d['y']),8192):
        sl=slice(i,i+8192)
        a=d['a'][sl]
        out.append(model(d['x'][sl],torch.zeros_like(a) if zero else a,d['prior'][sl]))
    return torch.cat(out)

def metrics(logits,d):
    p=logits.softmax(1)
    y=d['y']
    hit=p.gather(1,y[:,None]).flatten()
    prob,guess=p.max(1)
    ece=0.
    for i in range(10):
        m=(prob>=i/10)&(prob<(i+1)/10 if i<9 else prob<=1)
        if m.any():
            ece+=float((prob[m].sum()-(guess[m]==y[m]).sum()).abs())
    # Keep the contact metric distinct from a real hit through a screen.
    scores=[]
    for start in range(0,len(y),2048):
        ix=slice(start,start+2048)
        sh=torch.tensor([0.,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80])
        r=d['r'][ix,None]
        angle=(sh/r).clamp(-.32,.32)
        u=angle.cos()
        v=r*angle.sin()
        radius=torch.where(d['g'][ix,None]>0,44.,48.)
        miss=(d['scale'][ix,None,None]*torch.arange(-8.,9.)*u[:,:,None]-v[:,:,None]).abs()
        contact=(torch.sigmoid((radius[:,:,None]-miss)/8)*p[ix,None,:]).sum(2)
        actual=(d['offset'][ix,None]*u-v).abs().gather(1,contact.argmax(1)[:,None])
        scores.append(torch.cat([actual,(actual<radius).float()],1))
    m=torch.cat(scores).mean(0)
    return dict(nll=float(F.cross_entropy(logits,y)),brier=float((1+p.square().sum(1)-2*hit).mean()),
                ece=ece/len(y),miss=float(m[0]),overlap=float(m[1]))

def fit(data,static,epochs,batch,seed):
    torch.manual_seed(seed)
    net=Model(static)
    opt=torch.optim.AdamW(net.parameters(),lr=.0035,weight_decay=.01)
    sched=torch.optim.lr_scheduler.CosineAnnealingLR(opt,epochs,eta_min=.00025)
    history=[]
    train=data['train']
    for _ in range(epochs):
        for i in torch.randperm(len(train['y'])).split(batch):
            logits=net(train['x'][i],train['a'][i],train['prior'][i])
            loss=F.cross_entropy(logits,train['y'][i])+1e-3*(logits-train['prior'][i]).square().mean()
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(),1.)
            opt.step()
        sched.step()
        val=data['validation']
        nll=float(F.cross_entropy(predict(net,val),val['y']))
        if not history or nll<min(history):
            best={k:v.detach().clone() for k,v in net.state_dict().items()}
        history.append(nll)
    net.load_state_dict(best)
    cal=data['calibration']
    logits=predict(net,cal)
    temp=min([i/40 for i in range(24,73)],key=lambda t:float(F.cross_entropy(logits/t,cal['y'])))
    test=data['test']
    pred=predict(net,test)
    ref=dict(x=test['x'][0].tolist(),p={})
    with torch.no_grad():
        for a in [-1,0,1]:
            values=net(test['x'][:1],torch.tensor([float(a)]),test['prior'][:1])
            ref['p'][str(a)]=(values[0]/temp).softmax(0).tolist()
    return net.export(temp),dict(reference=ref,best=history.index(min(history))+1,validation=history,
      test=metrics(pred/temp,test),blind=metrics(predict(net,test,True)/temp,test),temperature=temp)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('output')
    p.add_argument('config')
    p.add_argument('shards',nargs='+')
    p.add_argument('--prior',nargs='+')
    p.add_argument('--epochs',type=int,default=16)
    p.add_argument('--batch',type=int,default=512)
    p.add_argument('--threads',type=int,default=2)
    args=p.parse_args()
    assert 1<=args.threads<=16 and 1<=args.epochs<=100 and 1<=args.batch<=65536
    torch.set_num_threads(args.threads)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    c,usage,groups=load(args.config,args.shards)
    assert (c['wave']==2)==bool(args.prior)
    if args.prior:
        old,initial,prior=load(args.prior[0],args.prior[1:])
        assert old['pilot']==c['pilot'] and old['train']==c['train'] and old['held']==c['held']
        assert old['wave']==1 and old['size']==c['size'] and old['seed']+initial['n']<=c['seed']
        groups['train']=np.concatenate([prior['train'],groups['train']])
        usage['prior']=initial
        del prior
    oracle=trained(c['pilot']['intercept']['net'])
    data={k:prepare(rows,oracle) for k,rows in groups.items()}
    del groups
    sizes={k:len(d['x']) for k,d in data.items()}
    print(sizes,flush=True)
    seed=1277000000+c['wave']
    net,report=fit(data,False,args.epochs,args.batch,seed)
    static,control=fit(data,True,args.epochs,args.batch,seed)
    prior=metrics(data['test']['prior'],data['test'])
    actor={**c['pilot'],'orbitals':{'model':net}}
    out=dict(wave=c['wave'],size=c['size'],model=actor,static=static,usage=usage,
             sizes=sizes,seed=seed,epochs=args.epochs,batch=args.batch,threads=args.threads,
             torch=torch.__version__,report=report,control=control,prior=prior)
    output=Path(args.output)
    assert output.suffix=='.json' and output.parent in [Path('runs/s7'),Path('season7/orbitals/work')]
    if output.parent==Path('runs/s7'):assert output.name.startswith('orbitals-')
    tmp=output.with_suffix('.tmp')
    tmp.write_text(json.dumps(out,separators=(',',':'),allow_nan=False))
    tmp.replace(output)
    print('prior',prior,'static',control['test'],'conditioned',report['test'],'blind',report['blind'])
if __name__=='__main__':
    main()
