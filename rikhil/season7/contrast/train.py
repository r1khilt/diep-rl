"""Cross-sectional action advantages for five identical-prefix branches."""
import argparse
import json
from pathlib import Path
import subprocess

import torch
from torch import nn

HERE = Path(__file__).resolve().parent
N, WIDTH, SCALE = 5, 32, 63
SEED, MARGIN = 970001018, .05
TRAIN = ["Kestrel","Cover","Duelist","Helm","Echo","Sparrow"]
HELD = ["Breach","Shadow","Pulse","Surge"]


def dataset(files):
    seen, hashes, rows = set(), set(), []
    usage = dict(jobs=0, ticks=0, verified=0, matched=0, informative=0)
    ranges = []
    for file in files:
        q = json.loads(file.read_text())
        hashes.add(q["hash"])
        assert len(q["rows"]) == q["n"]
        ranges.append([q["start"], q["n"]])
        for k in usage:
            usage[k] += q["usage"][k]
        for j, row in enumerate(q["rows"]):
            i = q["start"]+j
            assert 0 <= i < 2000000 and row["seed"] == 970000000+i
            if i in seen:
                raise ValueError("Overlapping starts")
            seen.add(i)
            assert row["enemy"] == (TRAIN+HELD)[i%10] and row["seat"] == i//30%2
            assert row["condition"] == ["standard","arena","open"][i//10%3]
            if "x" not in row:
                assert row["games"] == 1 and row["verified"] == 0
                continue
            assert len(row["x"]) == WIDTH and row["games"] == len(row["outcomes"]) == N
            assert row["verified"] == (row["at"]+1)*(N-1)
            assert all(0 < t <= 48 and r in (-1,0,1) for _,r,t in row["outcomes"])
            rows.append(row)
    rows.sort(key=lambda r:r["seed"])
    assert len(hashes) == 1 and usage["matched"] == len(rows)
    assert len(seen)+4*len(rows) == usage["jobs"]
    x = torch.tensor([r["x"] for r in rows], dtype=torch.float32)/SCALE
    y = torch.tensor([[q[0] for q in r["outcomes"]] for r in rows])
    assert torch.isfinite(y).all() and x.abs().max() <= 2
    split = {}
    held = torch.tensor([r["enemy"] in HELD for r in rows])
    available = torch.where(~held)[0]
    g = torch.Generator().manual_seed(SEED)
    ordered = available[torch.randperm(len(available),generator=g)]
    count = max(1, len(ordered)//5)
    split["fit"] = ordered[count:]
    split["fresh"] = ordered[:count]
    split["held"] = torch.where(held)[0]
    assert all(len(v) for v in split.values())
    return x, y, split, dict(hash=hashes.pop(), starts=len(seen), ranges=ranges, usage=usage)


def center(t):
    return t-t.mean(-1, keepdim=True)


class Contrast(nn.Module):
    def __init__(self,h):
        super().__init__()
        self.input = nn.Linear(WIDTH,h)
        self.dropout = nn.Dropout(.15)
        self.readout = nn.Linear(h,N)
        nn.init.zeros_(self.readout.weight)
        nn.init.zeros_(self.readout.bias)

    def forward(self,x):
        return center(self.readout(self.dropout(self.input(x).tanh())))


def compare(scores, y, fixed):
    code = scores.argmax(1)
    code[(scores.max(1).values-scores[:,0])<=MARGIN] = 0
    reward = y[torch.arange(len(y)),code]
    return dict(n=len(code), counts=code.bincount(minlength=N).tolist(),
                changed=(code>0).float().mean().item(),
                pairedGain=(reward-y[:,0]).mean().item(),
                vsConstant=(reward-y[:,fixed]).mean().item(),
                fixedGain=(y[:,fixed]-y[:,0]).mean().item(),
                hindsight=(y.max(1).values-y[:,0]).mean().item(),
                mse=(scores-center(y)).square().mean().item())


def run(args):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.manual_seed(SEED)
    torch.use_deterministic_algorithms(True)
    x, y, split, meta = dataset(args.inputs)
    ids = split["fit"]
    target = center(y)
    mean = target[ids].mean(0)
    # Fit conditional interactions after removing common state difficulty
    # and the per-action intercept. Restore the intercept only at deployment.
    policy = Contrast(args.hidden)
    optimizer = torch.optim.AdamW(policy.parameters(),lr=.004,weight_decay=.03)
    for _ in range(args.epochs):
        for j in ids[torch.randperm(len(ids))].split(256):
            loss = nn.functional.smooth_l1_loss(policy(x[j]),target[j]-mean,beta=.7)
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(policy.parameters(),1,error_if_nonfinite=True)
            optimizer.step()
    policy.eval()
    with torch.no_grad():
        # Shrink the learned variation on small panels. The fitted mean for
        # every action remains exactly its observed centered training mean.
        policy.readout.weight.mul_(.6)
        policy.readout.bias.mul_(.6)
        learned = policy(x)
        offset = mean-learned[ids].mean(0)
        scores = center(learned+offset)
        torch.testing.assert_close(scores[ids].mean(0),mean,rtol=1e-5,atol=2e-6)
        fixed = int(mean.argmax())
        model = dict(hidden=args.hidden,offset=offset.tolist(),
                     weights={k:v.flatten().tolist() for k,v in policy.state_dict().items()})
        result = subprocess.run(["node",str(HERE/"check.js")],check=True,capture_output=True,text=True,
              input=json.dumps(dict(model=model,x=(x[:128]*SCALE).round().tolist())))
        js = json.loads(result.stdout)
        assert js["hash"] == meta["hash"] and js["train"] == TRAIN and js["held"] == HELD
        actual = torch.tensor(js["scores"])
        torch.testing.assert_close(actual,scores[:128],rtol=1e-5,atol=2e-6)
        meta.update(epochs=args.epochs,hidden=args.hidden,seed=SEED,margin=MARGIN,
                    torch=torch.__version__,means=mean.tolist(),fixed=fixed,
                    bestNonzero=int(1+mean[1:].argmax()),parity=float((actual-scores[:128]).abs().max()),
                    splits={k:compare(scores[j],y[j],fixed) for k,j in split.items()})
    print(json.dumps(meta,indent=2))
    with args.output.open("x") as f:
        json.dump(dict(training=meta,model=model),f,separators=(",",":"),allow_nan=False)


if __name__=="__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output",type=Path)
    p.add_argument("inputs",type=Path,nargs="+")
    p.add_argument("--epochs",type=int,default=32)
    p.add_argument("--hidden",type=int,default=24)
    args = p.parse_args()
    assert args.epochs > 0 and 2 <= args.hidden <= 128
    run(args)
