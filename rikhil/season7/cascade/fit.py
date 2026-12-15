"""Fit rollout advantages from matched branches. No per-frame simulator data."""
import argparse
import json
import hashlib
from pathlib import Path
import torch
import torch.nn.functional as F
from torch import nn

def load(config,files):
    raw=Path(config).read_bytes().strip()
    c=json.loads(raw)
    digest=hashlib.sha256(raw).hexdigest()
    assert c['version']==1 and c['size'] in ('pilot','full')
    assert 1370000000<=c['seed'] and c['seed']+c['starts']<=1374000000
    parts={}
    for file in files:
        d=json.loads(Path(file).read_bytes())
        assert d['hash']==digest and d['done'] and d['offset'] not in parts
        assert d['usage']['jobs']==6*d['n'] and len(d['groups'])==2*d['n']
        parts[d['offset']]=d
    rows={'train':[],'held':[]}
    stats=dict(hash=digest,starts=0,jobs=0,ticks=0,active=0,reactions=0,changed=0,decisive=0)
    if 'scale' in c:
        scale=c['scale']
        run=scale['run']
        assert type(run)==int and 0<=run<64 and c['size']=='full'
        assert scale['seed']==c['seed']==1371100000+32768*run
        assert scale['noise']==c['seed']+4000000
        assert scale['bootstrapSeed']==1377900000+64*run
        assert scale['scheduled']==c['starts'] and 64<=c['starts']<=32768 and c['starts']%64==0
        stats['scale']=scale
    for offset,d in sorted(parts.items()):
        assert offset==stats['starts']
        stats['starts']+=d['n']
        assert stats['starts']<=c['starts']
        ticks=0
        for i,row in enumerate(d['groups']):
            j=offset+i//2
            assert row['seed']==c['seed']+j and row['seat']==i%2 and row['condition']==c['modes'][j//4%4]
            assert row['limit'] in range(256,497,48)
            branches=row['branches']
            assert len(branches)==3 and branches[0]['changed']==0
            for q in branches:
                assert q['result'] in (-1,0,1) and 0<q['ticks']<=row['limit']
                stats['decisive']+=int(q['result']!=0)
                ticks+=q['ticks']
                stats['changed']+=int(q['changed']>0)
                if not q['changed']:assert q==branches[0]
            stats['jobs']+=3
            if not row['first']:
                assert all(not b['changed'] for b in branches)
                continue
            context=row['first']
            assert row['limit']-192<=context['t']<row['limit']-128
            assert len(context['x'])==22 and max(map(abs,context['x']))<=2
            stats['active']+=1
            key='held' if j//16%4==3 else 'train'
            rows[key].append(row)
            stats['reactions']+=sum(b['reaction'] is not None and branches[0]['reaction'] is not None for b in branches[1:])
        assert ticks==d['usage']['ticks']
        stats['ticks']+=ticks
    assert stats['starts']>0 and stats['starts']%64==0
    return rows,stats

def reward(q):
    return q['balance']/70+.75*q['result']

def data(rows):
    x,y,mask=[],[],[]
    for row in rows:
        x.append(row['first']['x'])
        ref,*alts=row['branches']
        values=[reward(b)-reward(ref) for b in alts]
        valid=[b['reaction'] is not None and ref['reaction'] is not None for b in alts]
        values.extend((b['reaction']-ref['reaction'])/24 if v else 0. for b,v in zip(alts,valid))
        y.append(values)
        mask.append(valid)
    return torch.tensor(x,dtype=torch.float32),torch.tensor(y,dtype=torch.float32),torch.tensor(mask,dtype=torch.float32)

def fit(rows,stats,aux,epochs,batch,members):
    train=rows['train']
    held=rows['held']
    x,y,mask=data(train)
    vx,vy,vm=data(held)
    assert torch.isfinite(y).all() and torch.isfinite(vy).all()
    blocks={}
    for i,r in enumerate(train):
        blocks.setdefault(r['seed'],[]).append(i)
    blocks=list(blocks.values())
    model=dict(margin=.015,penalty=.25,members=[])
    preds=[]
    for k in range(members):
        torch.manual_seed(stats.get('scale',{}).get('bootstrapSeed',1377900000)+k)
        net=nn.Sequential(nn.Linear(22,24),nn.Tanh(),nn.Linear(24,16),nn.Tanh(),nn.Linear(16,4))
        with torch.no_grad():
            net[-1].weight.mul_(.1)
            net[-1].bias.zero_()
        opt=torch.optim.AdamW(net.parameters(),lr=.004,weight_decay=.02)
        sched=torch.optim.lr_scheduler.CosineAnnealingLR(opt,epochs,eta_min=.0004)
        sample=torch.randint(len(blocks),(len(blocks),))
        ids=torch.tensor([j for i in sample.tolist() for j in blocks[i]])
        for _ in range(epochs):
            for idx in ids[torch.randperm(len(ids))].split(batch):
                p=net(x[idx])
                losses=F.smooth_l1_loss(p,y[idx],reduction='none',beta=1.)
                loss=losses[:,:2].mean()
                if aux:
                    loss=loss+.5*(losses[:,2:]*mask[idx]).sum()/mask[idx].sum().clamp(min=1.)
                opt.zero_grad(set_to_none=True)
                loss.backward()
                torch.nn.utils.clip_grad_norm_(net.parameters(),1.)
                opt.step()
            sched.step()
        with torch.no_grad():
            preds.append(net(vx).clamp(-4,4))
            model['members'].append([dict(w=m.weight.flatten().tolist(),b=m.bias.tolist())
                for m in net if isinstance(m,nn.Linear)])
    pred=torch.stack(preds)
    mean=pred.mean(0)
    sd=pred.std(0,unbiased=False)
    score=mean[:,:2]-model['penalty']*sd[:,:2]
    pick=torch.cat([torch.full((len(held),1),model['margin']),score],1).argmax(1)
    change=torch.cat([torch.zeros((len(held),1)),vy[:,:2]],1).gather(1,pick[:,None]).flatten()
    metrics=dict(n=len(held),training=len(train),choices=torch.bincount(pick,minlength=3).tolist(),
        observedGain=float(change.mean()),fixedGains=vy[:,:2].mean(0).tolist(),
        gainRMSE=float((mean[:,:2]-vy[:,:2]).square().mean().sqrt()),
        zeroRMSE=float(vy[:,:2].square().mean().sqrt()),
        reactionRMSE=float((((mean[:,2:]-vy[:,2:]).square()*vm).sum()/vm.sum()).sqrt()*24) if aux else None,
        zeroReactionRMSE=float(((vy[:,2:].square()*vm).sum()/vm.sum()).sqrt()*24),
        reference=dict(x=vx[:4].tolist(),mean=mean[:4].tolist(),sd=sd[:4].tolist(),pick=pick[:4].tolist()))
    return dict(model=model,metrics=metrics)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('output')
    parser.add_argument('config')
    parser.add_argument('parts',nargs='+')
    parser.add_argument('--epochs',type=int,default=18)
    parser.add_argument('--batch',type=int,default=64)
    parser.add_argument('--members',type=int,default=8)
    o=parser.parse_args()
    assert 1<=o.epochs<=100 and 1<=o.members<=32 and 1<=o.batch<=65536
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    rows,usage=load(o.config,o.parts)
    print(usage,flush=True)
    out=dict(usage=usage,torch=torch.__version__,epochs=o.epochs,batch=o.batch,members=o.members)
    for name,aux in [('Reward',False),('Cascade',True)]:
        out[name]=fit(rows,usage,aux,o.epochs,o.batch,o.members)
        print(name,{k:v for k,v in out[name]['metrics'].items() if k!='reference'},flush=True)
    path=Path(o.output)
    assert path.suffix=='.json' and path.parent in [Path('runs/s7'),Path('season7/cascade/work')]
    if path.parent==Path('runs/s7'):assert path.name.startswith('cascade-')
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(out,allow_nan=False,separators=(',',':')))
    tmp.replace(path)
if __name__=='__main__':
    main()
