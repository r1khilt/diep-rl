"""CPU-only supervised forecaster. No rollout labels are available at play."""
import os
for key in ["OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS"]:
    os.environ[key] = "1"
import json
from pathlib import Path
import torch
from torch import nn
from torch.nn import functional as F
torch.set_num_threads(1)
torch.set_num_interop_threads(1)
torch.manual_seed(1795590000)
here = Path(__file__).resolve().parent
data = here.parents[1]/'runs/s7/undertow2-examples.bin'
raw = torch.from_file(str(data),size=data.stat().st_size//4,dtype=torch.float32)
episodes = [[],[]]
i = 0
while i < len(raw):
    n, val = int(raw[i]), int(raw[i+1])
    i += 2
    seq = raw[i:i+n*138].reshape(n,138)
    i += n*138
    episodes[val].append(seq)
assert list(map(len, episodes)) == [360,72]

class Echo(nn.Module):
    def __init__(self):
        super().__init__()
        self.item = nn.Linear(12,12)
        self.query = nn.Linear(24,12)
        self.rnn = nn.GRU(36,32,batch_first=True)
        self.head = nn.Linear(56,12)
    def forward(self, x):
        h = x[:,:,:24]
        t = x[:,:,24:120].reshape(*x.shape[:2],8,12)
        e = torch.tanh(self.item(t))
        q = torch.tanh(self.query(h)).unsqueeze(-2)
        att = ((q*e).sum(-1)*.5).masked_fill(t[:,:,:,11]==0,-80).softmax(-1)
        pool = (att.unsqueeze(-1)*t[:,:,:,11:12]*e).sum(-2)
        y,_ = self.rnn(torch.cat([h,pool],-1))
        return self.head(torch.cat([h,y],-1)).reshape(*h.shape[:2],6,2)

def pack(items, aug):
    x = nn.utils.rnn.pad_sequence(items,batch_first=True)
    y = x[:,:,120:].reshape(len(x),-1,6,3)
    if aug:
        sign = (torch.randint(2,(len(x),1,1,2))*2-1).float()
        x[:,:,:14] *= sign.repeat(1,1,7,1).flatten(2)
        t = x[:,:,24:120].reshape(len(x),-1,8,12)
        t[:,:,:,:8] *= sign.repeat(1,1,1,4)
        y[:,:,:,:2] *= sign
    return x, y[:,:,:,:2], y[:,:,:,2]

net = Echo()
optimizer = torch.optim.AdamW(net.parameters(),lr=.004)
train = sorted(episodes[0],key=len)
valid = sorted(episodes[1],key=len)
log=[]
best = float("inf")
for epoch in range(18):
    if epoch in [10,15]:
        optimizer.param_groups[0]['lr'] *= .4
    net.train()
    windows = []
    for seq in train:
        shift = int(torch.randint(64,()).item())
        windows.extend(seq[i:i+80] for i in range(-shift,len(seq),64) if i>=0)
        if shift: windows.append(seq[:80-shift])
    order = torch.randperm(len(windows)).tolist()
    for start in range(0,len(order),48):
        x,y,mask = pack([windows[i] for i in order[start:start+48]],True)
        pred=net(x)
        w=mask*(1+.75*x[:,:,14:15])
        loss=(F.smooth_l1_loss(pred,y,beta=.25,reduction='none').sum(-1)*w).sum()/w.sum().clamp_min(1)
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(net.parameters(),1)
        optimizer.step()
    net.eval()
    with torch.no_grad():
        total = torch.zeros(2,6)
        errors = torch.zeros(3,2,6)
        for start in range(0,len(valid),12):
            x,y,mask=pack(valid[start:start+12],False)
            m=torch.stack([mask*(1-x[:,:,14:15]),mask*x[:,:,14:15]])
            prediction=net(x)
            v=x[:,:,2:4,None].transpose(-1,-2)*6
            h=(x[:,:,16:17]*64+torch.arange(6)*12).clamp_max(30)
            linear=v*h.unsqueeze(-1)/180
            total += m.sum((1,2))
            for j,p in enumerate([torch.zeros_like(y),linear,prediction]):
                errors[j] += (m*((y-p).norm(dim=-1)*180)).sum((1,2))
        mae = errors/total.clamp_min(1)
        score = mae[2,:,2:5].mean().item()
        log.append(round(score,4))
        print(epoch+1,log[-1],flush=True)
        if score < best:
            best=score
            report={'bestEpoch':epoch+1,'counts':total.tolist(),'meanDistance':mae.tolist(),
                    'games':[len(train),len(valid)],'frames':[sum(map(len,a)) for a in episodes]}
            state={k:v.tolist() for k,v in net.state_dict().items()}
            sample=valid[0][:80].unsqueeze(0)
            witness=net(sample).squeeze(0).tolist()
(here/'network.json').write_text(json.dumps(state,separators=(',',':')))
(here/'fit.json').write_text(json.dumps(dict(report,loss=log),separators=(',',':')))
(here.parents[1]/'runs/s7/undertow2-parity.json').write_text(json.dumps([sample[0,:,:120].tolist(),witness]))
