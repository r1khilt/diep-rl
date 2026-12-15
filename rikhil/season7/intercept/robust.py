"""Exploratory training variant. Reuse the exact pilot data and inference ABI."""
import argparse
import json
from pathlib import Path
import re
import torch
import torch.nn.functional as F
from fit import Model, bins, load, predict, score_forecast

def groups(files,data):
    # Restore mode membership in the same shard, start and seat order as load.
    # Mode and horizon strata are used only for weighting, never by the actor.
    modes=['standard','physics','arena','open']
    ids={k:[] for k in data}
    for filename in files:
        part=json.loads(Path(filename).read_bytes())
        for i,g in enumerate(part['games']):
            j=part['start']+i//2
            group={5:'validation',6:'calibration',7:'test'}.get((j//16)%8,'train')
            ids[group].append((modes.index(g['condition']),g['n']))
    for k,d in data.items():
        counts=torch.tensor(ids[k],dtype=torch.long)
        mode=torch.repeat_interleave(counts[:,0],counts[:,1])
        assert len(mode)==len(d['x'])
        long=(d['x'][:,1]>.5).long()   # More than 29 ticks to projected crossing.
        group=mode*2+long
        totals=group.bincount(minlength=8).float()
        # Half empirical risk, half equally weighted cells. Bound influence
        # from scarce cells. Normalize before using mini-batch means.
        w=(.5+.5*len(mode)/(8*totals[group])).clamp(max=3.)
        d.update(weight=w/w.mean(),group=group)

def loss(logits,d,i):
    # CRPS scores cumulative probabilities in bin order. A second proper score
    # checks soft geometric overlap probabilities at candidate aim offsets.
    p=logits.softmax(1)
    y=d['y'][i]
    nll=F.cross_entropy(logits,y,reduction='none',label_smoothing=.01)
    hist=F.one_hot(y,17)
    crps=(p-hist).cumsum(1).square().mean(1)
    shifts=logits.new_tensor([-80.,-60,-44,-30,-20,-10,0,10,20,30,44,60,80])
    distance=d['r'][i,None]
    angle=(shifts/distance).clamp(-.32,.32)
    u=angle.cos()
    v=distance*angle.sin()
    radius=torch.where(d['g'][i,None]>0,44.,48.)
    errors=(d['scale'][i,None,None]*bins*u[:,:,None]-v[:,:,None]).abs()
    predicted=(torch.sigmoid((radius[:,:,None]-errors)/8)*p[:,None,:]).sum(2)
    actual=torch.sigmoid((radius-(d['obs'][i,None]*u-v).abs())/8)
    brier=(predicted-actual).square().mean(1)
    return (nll+2*crps+1.5*brier)*d['weight'][i]

@torch.no_grad()
def validation(network,d):
    exp=[]
    for i in torch.arange(len(d['y'])).split(2048):
        exp.append(loss(network(d['x'][i]),d,i))
    return float(torch.cat(exp).mean())

def learn(data,epochs,batch):
    train=data['train']
    net=Model()
    opt=torch.optim.AdamW(net.parameters(),lr=.005,weight_decay=.003)
    sched=torch.optim.lr_scheduler.CosineAnnealingLR(opt,epochs,eta_min=.00025)
    history=[]
    for epoch in range(epochs):
        net.train()
        for idx in torch.randperm(len(train['y'])).split(batch):
            logits=net(train['x'][idx])
            objective=loss(logits,train,idx).mean()
            opt.zero_grad(set_to_none=True)
            objective.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(),2.)
            opt.step()
        sched.step()
        net.eval()
        val=validation(net,data['validation'])
        if not history or val<min(history):
            best={k:v.detach().clone() for k,v in net.state_dict().items()}
        history.append(val)
    net.load_state_dict(best)
    calibration=data['calibration']
    raw=predict(net,calibration)
    # Calibrate against the unweighted deployment mix, with no test tuning.
    temperature=min([i/40 for i in range(20,101)],
                     key=lambda t:float(F.cross_entropy(raw/t,calibration['y'])))
    test=data['test']
    pred=predict(net,test)
    counts=train['y'].bincount(minlength=17).float()+1
    prior=(counts+counts.flip(0))/(2*counts.sum())
    return net.export(temperature),dict(validation=history,best=history.index(min(history))+1,
        sizes={k:len(d['y']) for k,d in data.items()},temperature=temperature,
        groups=train['group'].bincount(minlength=8).tolist(),
        test=score_forecast(pred,temperature,test,prior),
        reference=dict(x=(60*test['x'][0]).round().int().tolist(),p=(pred[0]/temperature).softmax(0).tolist()))

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('name')
    ap.add_argument('config')
    ap.add_argument('shards',nargs='+')
    ap.add_argument('--epochs',type=int,default=24)
    ap.add_argument('--batch',type=int,default=512)
    ap.add_argument('--threads',type=int,default=2)
    args=ap.parse_args()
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
    groups(args.shards,data)
    net,report=learn(data,args.epochs,args.batch)
    model={**c['pilot'],'intercept':dict(mode='learned',net=net)}
    out=dict(usage=usage,hash=digest,epochs=args.epochs,batch=args.batch,threads=args.threads,
             torch=torch.__version__,report=report,model=model,variant='robust')
    p=Path('runs/s7')/(args.name+'.json')
    p.with_suffix('.tmp').write_text(json.dumps(out,separators=(',',':'),allow_nan=False))
    p.with_suffix('.tmp').replace(p)
    print(usage,report['best'],report['temperature'],report['test'])

if __name__=='__main__':
    main()
