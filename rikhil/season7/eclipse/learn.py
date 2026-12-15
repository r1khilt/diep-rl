"""Learn terminal return distributions for paired tactical interventions."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

import torch
from torch.nn import functional as F

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from season7.rollout import learn as rollout

fit = rollout.fit
METHODS = {"Flat": ("mlp", "categorical"), "Eye": ("attention", "categorical"),
           "Memory": ("gru", "categorical"), "Joint": ("both", "categorical"),
           "Layers": ("depth", "categorical"), "Contrast": ("both", "contrast"),
           "Mean": ("both", "mean")}
EPOCHS = {"eclipsepilot": 20, "eclipsefirst": 12, "eclipsestride": 12, "eclipselong": 12}
SEED = 2009845000
RECIPE = dict(hidden=32, batch=48, rate=.0025, wd=.001, value=.08, pair=.65, l2=.002)


def objective(q, v, outcomes, method):
    """Draw has logit zero. The other two heads use independent networks."""
    if method == "mean":
        prediction = q[0] - q[0][:, :1]
        target = outcomes - outcomes[:, :1]
        loss = (prediction[:, 1:] - target[:, 1:]).square().mean()
        auxiliary = (v[0] - outcomes[:, 0]).square().mean()
        regularizer = q[0].square().mean()
    else:
        win, loss_logit = q
        logits = torch.stack([loss_logit, torch.zeros_like(win), win], -1)
        loss = F.cross_entropy(logits.flatten(0, 1), (outcomes.long()+1).flatten())
        if method == "contrast":
            p = logits.softmax(-1)
            expected = p[..., 2] - p[..., 0]
            error = expected - outcomes
            loss = loss + RECIPE["pair"]*(error[:, 1:]-error[:, :1]).square().mean()
        auxiliary = ((v[0] - (outcomes[:, 0] == 1).float()).square().mean()
                     + (v[1] - (outcomes[:, 0] == -1).float()).square().mean())/2
        regularizer = (win.square().mean() + loss_logit.square().mean())/2
    total = loss + RECIPE["value"]*auxiliary + RECIPE["l2"]*regularizer
    return total, torch.stack([total, loss, auxiliary]).detach()


def self_check():
    y = torch.zeros(2, fit.ACTIONS)
    y[:, 1], y[:, 2] = 1, -1
    for key in ("mean", "categorical", "contrast"):
        q = torch.zeros(2, 2, fit.ACTIONS, requires_grad=True)
        loss, _ = objective(q, torch.zeros(2, 2), y, key)
        loss.backward()
        assert (q.grad[0, :, 1] < 0).all() and (q.grad[0, :, 2] > 0).all()
        if key != "mean":
            assert (q.grad[1, :, 1] > 0).all() and (q.grad[1, :, 2] < 0).all()
            assert (q.grad[:, :, 3] > 0).all()


def train(data, variant, method, seed, epochs):
    heads = []
    for j in range(1 if method == "mean" else 2):
        torch.manual_seed(seed+1000*j)
        heads.append(fit.Pilot(variant, RECIPE["hidden"], prior=0))
    params = [p for net in heads for p in net.parameters()]
    opt = torch.optim.AdamW(params, lr=RECIPE["rate"], weight_decay=RECIPE["wd"])
    order = torch.Generator().manual_seed(seed ^ 0x18361)
    history = []
    x, index, y = data
    for epoch in range(epochs):
        for g in opt.param_groups:
            g["lr"] = RECIPE["rate"]*(1-.85*epoch/(epochs-1))
        metrics = torch.zeros(3)
        for ids in torch.randperm(len(x), generator=order).split(RECIPE["batch"]):
            opt.zero_grad(set_to_none=True)
            t = index[ids]
            batch = x[ids, :int(t.max())+1].float()/60
            ix = (torch.arange(len(ids)), t)
            out = [net(batch) for net in heads]
            loss, row = objective([q[ix] for q, _, _ in out], [v[ix] for _, v, _ in out],
                                  y[ids, :, 0], method)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 1., error_if_nonfinite=True)
            opt.step()
            metrics += row*len(ids)/len(x)
        history.append(dict(zip(["total", "likelihood_or_mse", "auxiliary"], metrics.tolist())))
    return [p.eval() for p in heads], history


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", choices=EPOCHS)
    parser.add_argument("--models", nargs="+", choices=METHODS, default=list(METHODS))
    opts = parser.parse_args()
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    self_check()
    stage = opts.stage
    subprocess.run(["node", "--single-threaded", "--single-threaded-gc",
                    "season7/eclipse/data.js", "verify", stage], check=True)
    raw = (fit.ROOT / f"gust-{stage}-manifest.json").read_bytes()
    manifest = json.loads(raw)
    rows = rollout.records(manifest)
    data = rollout.tensors(rows)
    for label in opts.models:
        variant, method = METHODS[label]
        for i in range(2 if stage == "eclipsepilot" else 3):
            seed, epochs = SEED+i, EPOCHS[stage]
            dest = fit.ROOT / f"{stage}-{label.lower()}-{i}.json"
            settings = dict(stage=stage, seed=seed, variant=variant, method=method,
                            manifest=sha256(raw).hexdigest(), epochs=epochs,
                            recipe=RECIPE, version=str(torch.__version__))
            if dest.exists():
                prev = json.loads(dest.read_text())
                if any(prev.get(k) != v for k, v in settings.items()):
                    raise ValueError("Incompatible existing fit")
                continue
            nets, history = train(data, variant, method, seed, epochs)
            heads = [dict(net=net.export(manifest["stride"]), probe=rollout.parity(net, rows, data))
                     for net in nets]
            packet = dict(**settings, history=history, heads=heads)
            tmp = dest.with_suffix(".tmp")
            tmp.write_text(json.dumps(packet, separators=(",", ":"), allow_nan=False))
            tmp.replace(dest)
            print(label, i, history[-1], flush=True)


if __name__ == "__main__":
    main()
