"""Distill the two-wing counterfactual contact surface into a camera policy."""
import os
for k in ['OMP_NUM_THREADS','MKL_NUM_THREADS','VECLIB_MAXIMUM_THREADS','OPENBLAS_NUM_THREADS']:
    os.environ[k]='1'
from pathlib import Path
import torch
from torch import nn
import json
torch.set_num_threads(1)
torch.set_num_interop_threads(1)
torch.manual_seed(1799520000)
here=Path(__file__).resolve().parent
src=here.parents[1]/'runs/s7/selene-examples.bin'
examples=torch.from_file(str(src),size=src.stat().st_size//4).reshape(-1,77)
train=examples[examples[:,0]==0]
valid=examples[examples[:,0]==1]
x,y=train[:,1:25],train[:,25:]
v,w=valid[:,1:25],valid[:,25:]
flip=torch.ones(24)
flip[[4,6,7,8,11,16,17,18]]=-1
x=torch.cat([x,x*flip])
y=torch.cat([y,y.reshape(-1,2,26).flip(2).flatten(1)])
net=nn.Sequential(nn.Linear(24,64),nn.Tanh(),nn.Linear(64,48),nn.Tanh(),nn.Linear(48,52))
opt=torch.optim.AdamW(net.parameters(),lr=.005)
logs=[]
best=float('inf')
def score(y,z):
    return y.gather(1,z.argmax(1,keepdim=True)).mean().item()
for epoch in range(34):
    if epoch in [18,27]:
        opt.param_groups[0]['lr']*=.3
    for j in torch.randperm(len(x)).split(512):
        pred=net(x[j])
        loss=((pred-y[j]).square()*(1+y[j])).mean()
        opt.zero_grad()
        loss.backward()
        opt.step()
    with torch.no_grad():
        pred=net(v)
        loss=(pred-w).square().mean().item()
        logs.append([loss,score(w[:,:26],pred[:,:26]),score(w[:,26:],pred[:,26:])])
        if loss<best:
            best=loss
            artifact={'layers':[{'w':layer.weight.tolist(),'b':layer.bias.tolist()} for layer in net if isinstance(layer,nn.Linear)]}
            witness=[v[:5].tolist(),pred[:5].tolist()]
            chosen=epoch
report={'train':len(train),'valid':len(valid),'epoch':chosen+1,'log':logs,
        'straight':w[:,[6,19]].mean().item(),'oracle':w[:,:26].max(1).values.mean().item()}
print(report['train'],report['valid'],report['straight'],logs[chosen],report['oracle'])
for key,value in [('model',artifact),('fit',report),('witness',witness)]:
    (here/(key+'.json')).write_text(json.dumps(value,separators=(',',':')))
