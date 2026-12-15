"""Learn fan-to-fan dynamics from uniformly randomized Ribbon trajectories."""
import argparse
import base64
import json
from pathlib import Path
import subprocess
import time

import numpy as np
import torch
from torch import nn

HERE = Path(__file__).resolve().parent
N, D, STEP, WARM, SCALE = 5, 32, 16, 96, 63
DISCOUNT, HP = .88, 16
ROW = np.dtype([("x", "i1", (D,)), ("code", "u1"), ("hp", "<i2", (2,))])


def data(files, seed):
    headers, raw, lengths, ids, results = [], bytearray(), [], [], []
    seen = set()
    for path in files:
        q = json.loads(path.read_text())
        rows = q.pop("rows")
        assert q["bytes"] == ROW.itemsize and (q["scale"], q["warm"], q["step"]) == (SCALE, WARM, STEP)
        assert q["seed"] == 933000000 and q["start"] >= 0 and q["start"]+q["n"] <= 1000000
        assert len(rows) == 2*q["n"] == q["usage"]["jobs"]
        assert sum(r["ticks"] for r in rows) == q["usage"]["ticks"]
        if headers:
            assert headers[0]["hash"] == q["hash"] and headers[0]["limit"] == q["limit"]
        starts = range(q["start"], q["start"]+q["n"])
        if seen.intersection(starts):
            raise ValueError("Repeated training start")
        seen.update(starts)
        size = len(raw)
        for i, r in enumerate(rows):
            b = base64.b64decode(r["data"], validate=True)
            count = max(0, (r["ticks"]-WARM+STEP-1)//STEP)
            assert len(b) == ROW.itemsize*count and 0 < r["ticks"] <= q["limit"]
            assert r["result"] in (-1, 0, 1)
            if r["timeout"]:
                assert r["ticks"] == q["limit"] and r["result"] == 0
            if count:
                ids.append(q["start"]+i//2)
                raw.extend(b)
                lengths.append(count)
                results.append(r["result"])
        assert len(raw)-size == q["transitions"]*ROW.itemsize
        headers.append(q)
    assert len(seen) >= 8
    hold = np.random.default_rng(seed).permutation(sorted(seen))[:max(3, len(seen)//7)]
    valid = np.repeat(np.isin(ids, hold), lengths)
    rows = np.frombuffer(raw, dtype=ROW)
    ends = np.cumsum(lengths)-1
    nxt = np.arange(len(rows))+1
    nxt[ends] = ends
    starts = np.r_[0, ends[:-1]+1]
    remain = np.repeat(ends, lengths)-np.arange(len(rows))
    assert np.all(rows["code"] < N)
    assert np.isin(rows["x"][:, 0], [0, SCALE]).all()
    assert not rows["code"][rows["x"][:, 0] == 0].any()
    x = rows["x"].astype(np.float32)/SCALE
    c = rows["code"].astype(np.int64)
    # Health remains strictly evaluator-side. Small positive regeneration
    # is not a cost. Train one head for each side's nonnegative HP loss.
    hp = np.maximum(0, rows["hp"].astype(np.float32)/(64*HP))
    gain = hp[:, 1]-hp[:, 0]
    tail = np.zeros_like(gain)
    # One terminal point bonus at the boundary after the final transition.
    bonus = np.zeros_like(gain)
    bonus[ends] = results
    tail += bonus
    for k in range(1, 5):
        idx = np.flatnonzero(remain >= k)
        tail[idx] += DISCOUNT**(k-1)*(gain[idx+k]+DISCOUNT*bonus[idx+k])
    assert np.array_equal(nxt[ends], ends) and (remain[starts] == np.array(lengths)-1).all()
    keys = ["jobs", "ticks"]
    meta = dict(hash=headers[0]["hash"], inputs=[(h["start"], h["n"]) for h in headers],
                cap=headers[0]["limit"], starts=len(seen), forecastStarts=len(hold),
                usage={k:sum(h["usage"][k] for h in headers) for k in keys},
                transitions=len(rows), train=int((~valid).sum()), forecast=int(valid.sum()),
                active=np.bincount(c[x[:, 0] > 0], minlength=N).tolist())
    tensors = tuple(torch.from_numpy(v) for v in (x,c,hp,tail,nxt,remain,valid))
    return tensors, meta


class Dynamics(nn.Module):
    def __init__(self, h):
        super().__init__()
        self.encode = nn.Linear(D,h)
        self.mix = nn.Linear(h,h)
        self.action = nn.Embedding(N,h)
        self.decode = nn.Linear(h,D+3)
        with torch.no_grad():
            self.action.weight.mul_(.1)
            self.decode.weight.mul_(.15)
            self.decode.bias.zero_()
            self.decode.bias[D:D+2] = -2

    def forward(self, x, a):
        h = self.encode(x).tanh()
        z = h+(self.mix(h)+self.action(a)).tanh()
        delta, hp, tail = self.decode(z).split([D,2,1], dim=-1)
        return x+delta, nn.functional.softplus(hp), tail.squeeze(-1)

    def expand(self, x):
        a = torch.arange(N).expand(*x.shape[:-1], N)
        return self(x.unsqueeze(-2), a)

    def export(self):
        return dict(hidden=self.encode.out_features, gamma=DISCOUNT,
                    weights={k:v.flatten().tolist() for k,v in self.state_dict().items()})


def mse(y, estimate):
    return (y-estimate).square().mean().item()


@torch.no_grad()
def diagnostics(m, tensors, digest):
    x,c,hp,tail,nxt,remain,valid = tensors
    active = x[:,0] > .5
    test = torch.where(valid & active)[0]
    train = torch.where(~valid & active)[0]
    assert len(test) and len(train)
    pred, loss, value = m(x[test], c[test])
    # Visibility is a separate target. Motion accuracy is evaluated only
    # when both frames contain a positively identified, visible rival.
    match = (remain[test]>0) & active[nxt[test]]
    ids = test[match]
    q = {}
    for label, region in [("distance",slice(1,2)),("rivalVelocity",slice(4,6)),("lanes",slice(20,32))]:
        obs = x[nxt[ids],region]
        q[label] = dict(model=mse(obs,pred[match,region]), persistence=mse(obs,x[ids,region]))
    # Test the two-step rollout against the next two observed action choices.
    keep = (remain[ids]>1) & active[nxt[nxt[ids]]]
    two = ids[keep]
    p2, _, _ = m(pred[match][keep], c[nxt[two]])
    q["twoStepVelocity"] = dict(model=mse(x[two+2,4:6],p2[:,4:6]),
                                persistence=mse(x[two+2,4:6],x[two,4:6]))
    q["hp"] = dict(model=mse(hp[test],loss), trainMean=mse(hp[test],hp[train].mean(0)))
    q["value"] = dict(model=mse(tail[test],value), trainMean=mse(tail[test],tail[train].mean()))
    q.update(active=len(test), matched=len(ids), twoStep=len(two))
    sample = x[test[:48]]
    first, losses, v = m.expand(sample)
    expected = torch.cat([first,losses,v[...,None]],dim=-1)
    penalty = .008*(torch.arange(N)>0)
    _, loss2, v2 = m.expand(first)
    r2 = loss2[...,1]-loss2[...,0]+DISCOUNT*v2-penalty
    best = torch.where(first[...,0]>.5,r2.amax(-1),r2[...,0])
    score = losses[...,1]-losses[...,0]+DISCOUNT*best-penalty
    checked = subprocess.run(["node",str(HERE/"parity.js")], text=True, check=True,
        input=json.dumps(dict(network=m.export(),x=sample.tolist())),capture_output=True)
    actual = json.loads(checked.stdout)
    assert digest == actual["hash"]
    for key,ref in [("prediction",expected),("scores",score)]:
        out = torch.tensor(actual[key])
        torch.testing.assert_close(out,ref,rtol=1e-5,atol=3e-6)
        q[key+"Error"] = (out-ref).abs().max().item()
    return q


def fit(args):
    torch.set_num_threads(args.threads)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    torch.manual_seed(args.seed)
    start = time.monotonic()
    tensors, meta = data(args.inputs, args.seed)
    x,c,hp,tail,nxt,remain,valid = tensors
    print("Samples",meta,flush=True)
    ids = torch.where(~valid)[0]
    model = Dynamics(args.hidden)
    opt = torch.optim.AdamW(model.parameters(),lr=.003,weight_decay=.005)
    for epoch in range(args.epochs):
        for i in ids[torch.randperm(len(ids))].split(512):
            forecast,rates,value = model(x[i],c[i])
            mask = (remain[i]>0).float()
            dyn = (forecast-x[nxt[i]]).square().mean(-1)
            label = hp[i]
            # Poisson deviance up to an additive constant for nonnegative
            # expected losses. Weight the more frequent geometric labels too.
            damage = (rates-label*rates.log()).sum(-1)
            cost = 3*dyn*mask+damage+.18*(value-tail[i]).square()
            # Backpropagate through the same two transitions used at deployment.
            j = nxt[i]
            second,_,_ = model(forecast,c[j])
            cost += ((second-x[nxt[j]]).square().mean(-1)*(remain[i]>1))
            loss = cost.mean()
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(),1,error_if_nonfinite=True)
            opt.step()
    model.eval()
    meta.update(seed=args.seed,epochs=args.epochs,hidden=args.hidden,torch=torch.__version__,
                metrics=diagnostics(model,tensors,meta["hash"]), seconds=time.monotonic()-start)
    print(json.dumps(meta,indent=2))
    with args.output.open("x") as f:
        json.dump(dict(training=meta,network=model.export()),f,allow_nan=False,separators=(",",":"))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output",type=Path)
    p.add_argument("inputs",type=Path,nargs="+")
    p.add_argument("--seed",type=int,default=933002303)
    p.add_argument("--epochs",type=int,default=24)
    p.add_argument("--threads",type=int,default=1)
    p.add_argument("--hidden",type=int,default=48)
    opt = p.parse_args()
    assert opt.epochs > 0 and 4 <= opt.hidden <= 256 and opt.threads > 0
    fit(opt)
