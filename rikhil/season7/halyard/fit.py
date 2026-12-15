"""A matched test of fixed skips and learned attention over depth.

The entire sequence is an observed prefix ending at the first decision.
There is no future observation inside a training example. All seven terminal
outcomes enter the loss and are unavailable inputs to the deployed network.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import os
import sys

import torch
from torch import nn
from torch.nn import functional as F

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "sextant"))
from fit import load, tensors

ROOT = Path("runs/s7")
D = 24
H = 3
FF = D * 2
DEPTH = 4
SEEDS = [1518000000, 1518000001, 1518000002]
BATCH = 256
EPOCHS = 18


def rms(x):
    return x * (x.square().mean(-1, keepdim=True) + 1e-5).rsqrt()


def read_depth(streams, query):
    # All previous sublayer outputs and the original input are values.
    # A separate learned query reads RMS-normalized keys at every depth.
    if len(streams) == 1:
        return streams[0]
    values = torch.stack(streams, -2)
    weights = (rms(values) * query).sum(-1).softmax(-1)
    return (weights.unsqueeze(-1) * values).sum(-2)


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.qkv = nn.Linear(D, 3*D)
        self.proj = nn.Linear(D, D)
        self.up = nn.Linear(D, FF)
        self.down = nn.Linear(FF, D)

    def temporal(self, state, valid):
        # The last frame attends only to delivered history, including itself.
        b, t, _ = state.shape
        q, k, v = self.qkv(rms(state)).view(b, t, 3, H, D//H).permute(2, 0, 3, 1, 4)
        score = (q @ k.transpose(-1, -2)) * ((D//H)**-.5)
        w = score.masked_fill(~valid[:, None, None, :], -1e6).softmax(-1)
        x = (w @ v).transpose(1, 2).reshape(b, t, D)
        return self.proj(x)

    def ff(self, x):
        return self.down(F.silu(self.up(rms(x))))


class Model(nn.Module):
    def __init__(self, mode="skip"):
        super().__init__()
        if mode not in ("skip", "depth", "uniform"):
            raise ValueError("Unknown mixing rule")
        self.mode = mode
        self.state = nn.Linear(18, D)
        self.token = nn.Linear(10, D)
        self.query = nn.Linear(18, D)
        self.mix = nn.Linear(D, D, bias=False)
        self.position = nn.Parameter(torch.randn(8, D)*.1)
        self.blocks = nn.ModuleList(Block() for _ in range(DEPTH))
        self.out = nn.Linear(D, 7)
        self.keys = nn.Parameter(torch.zeros(2*DEPTH, D), requires_grad=mode == "depth")

    def forward(self, x, objects, valid, mask):
        token = self.token(objects).tanh()
        dot = (token*self.query(x).unsqueeze(-2)).sum(-1) * D**-.5
        w = dot.masked_fill(~mask, -1e6).softmax(-1)*mask
        z = (self.state(x) + self.mix((token*w.unsqueeze(-1)).sum(-2))).tanh()
        z = z + self.position
        if self.mode == "skip":
            for block in self.blocks:
                z = z + block.temporal(z, valid)
                z = z + block.ff(z)
        else:
            streams = [z]
            for i, block in enumerate(self.blocks):
                streams.append(block.temporal(z, valid))
                z = read_depth(streams, self.keys[2*i])
                streams.append(block.ff(z))
                z = read_depth(streams, self.keys[2*i+1])
        values = self.out(rms(z[:, -1]))
        return values-values.mean(-1, keepdim=True)

    def export(self):
        return {k: v.tolist() for k,v in self.state_dict().items() if k!="keys" or self.mode=="depth"}


def predict(net, dataset):
    with torch.no_grad():
        return torch.cat([net(*(a[idx] for a in dataset[:4])) for idx in torch.arange(len(dataset[0])).split(BATCH)])


def train_one(mode, seed, train, dev, smoke):
    torch.manual_seed(seed)
    net = Model(mode)
    # Learners see identical examples and minibatch order, including the
    # many prefixes whose actions are equivalent at termination.
    optimizer = torch.optim.AdamW(net.parameters(), lr=.0025, weight_decay=.025)
    points = (train[-1][:,:,0]+1)*.5
    target = points-points.mean(-1, keepdim=True)
    sampler = torch.Generator().manual_seed(seed+100)
    losses = []
    for epoch in range(1 if smoke else EPOCHS):
        rate = .0025*(.15+.85*(1+math.cos(math.pi*epoch/EPOCHS))/2)
        for group in optimizer.param_groups:
            group["lr"] = rate
        value = 0.
        for idx in torch.randperm(len(points), generator=sampler).split(BATCH):
            q = net(*(a[idx] for a in train[:4]))
            loss = F.mse_loss(q,target[idx])
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            nn.utils.clip_grad_norm_(net.parameters(),1.,error_if_nonfinite=True)
            optimizer.step()
            value += float(loss.detach())*len(idx)
        losses.append(value/len(points))
        if (epoch+1)%3==0 or epoch==0:
            print(mode,seed,epoch+1,round(losses[-1],8),flush=True)
    return dict(net=net.export(),seed=seed,loss=losses,
                parameters=sum(p.numel() for p in net.parameters() if p.requires_grad))


def save(file,data):
    tmp=file.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,separators=(",",":"),allow_nan=False))
    os.replace(tmp,file)


def fit(mode, smoke=False):
    train,dev = load("train"),load("dev")
    tag="halyard-"+("smoke-" if smoke else "")+mode
    inputs=[train["sha256"],dev["sha256"]]
    active=[r for r in train["samples"] if r[0]]
    x=tensors(active[:256] if smoke else active)
    y=tensors(dev["samples"][:64] if smoke else dev["samples"])
    points=(y[-1][:,:,0]+1)*.5
    models,values=[],[]
    seeds=SEEDS[:1] if smoke else SEEDS
    code=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    config=dict(hashes=inputs,mode=mode,depth=DEPTH,heads=H,dim=D,batch=BATCH,
                epochs=1 if smoke else EPOCHS,torch=str(torch.__version__),script=code,seeds=seeds)
    for seed in seeds:
        path=ROOT/(tag+"-"+str(seed)+".json")
        if not path.exists():
            save(path,dict(config=config,**train_one(mode,seed,x,y,smoke)))
        row=json.loads(path.read_text())
        assert row.pop("config")==config and row["seed"]==seed
        net=Model(mode)
        weights={k:torch.tensor(v) for k,v in row["net"].items()}
        weights.setdefault("keys",torch.zeros_like(net.keys))
        net.load_state_dict(weights,strict=True)
        models.append(row)
        values.append(predict(net,y))
    average=torch.stack(values).mean(0)
    choice=torch.where(y[2][:,-1],average.argmax(-1),0)
    value=points[torch.arange(len(choice)),choice]
    sample=[0,len(choice)//2,len(choice)-1]
    packet=dict(config=config,models=models,indices=sample,trace=average[sample].tolist(),
                score=float(value.double().mean()),choices=choice.tolist(),eligible=len(x[0]))
    save(ROOT/(tag+".json"),packet)
    print(mode,"score",packet["score"],"parameters",models[0]["parameters"],flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=["skip","depth","uniform"])
    parser.add_argument("--smoke",action="store_true")
    args=parser.parse_args()
    fit(args.mode,args.smoke)
