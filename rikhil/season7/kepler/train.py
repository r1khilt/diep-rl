"""Fit residual trajectory forecasts on causal camera sequences.

All five variants use identical ordered examples, reflection coins, seeds,
optimizer settings and model shapes. The ablations disable information paths.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import time

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

ROOT = Path("runs/s7")
MODES = ("flat", "pool", "attention", "memory", "both")
HP = dict(hidden=32, token=16, lr=.003, epochs=12, batch=80, beta=.10, seed=1799340000)
H = [4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 68, 80]
DIM, TOKENS, CHANNELS, STEPS, WIDTH = 41, 8, 10, 32, 121


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load(part):
    prefix = ROOT/f"kepler-{part}"
    meta = json.loads(Path(f"{prefix}-meta.json").read_text())
    assert meta["horizons"] == H and meta["key"] == part
    assert [meta[k] for k in ("dim", "capacity", "token", "unroll", "width")] == [DIM, TOKENS, CHANNELS, STEPS, WIDTH]
    lengths = json.loads(Path(f"{prefix}-lengths.json").read_text())
    assert sha(json.dumps(lengths, separators=(",", ":")).encode()) == meta["lengths"]
    assert len(lengths) == meta["groups"] and sum(lengths) == meta["frames"]
    assert min(lengths) >= 1 and max(lengths) <= STEPS
    raw = Path(f"{prefix}.bin").read_bytes()
    assert sha(raw) == meta["sha256"]
    rows = np.frombuffer(raw, np.float32).reshape(meta["frames"], -1)
    assert rows.shape[1] == WIDTH + len(H)*3 and np.isfinite(rows).all()
    assert np.isin(rows[:, DIM:WIDTH:CHANNELS], [0., 1.]).all()
    assert np.isin(rows[:, WIDTH+2::3], [0., 1.]).all() and rows[:, WIDTH+2].all()
    out = np.zeros((len(lengths), STEPS, rows.shape[1]), np.float32)
    valid = np.arange(STEPS)[None, :] < np.asarray(lengths)[:, None]
    out[valid] = rows
    return torch.from_numpy(out), meta


def reflect(u, flags, odd):
    # A single random reflection per whole sequence, including all targets.
    v = u.clone()
    cols = odd + list(range(WIDTH+1, v.size(-1), 3))
    v[:, :, cols] *= torch.where(flags, -1., 1.)[:, None, None]
    return v


class Forecast(nn.Module):
    def __init__(self, mode):
        super().__init__()
        self.mode = mode
        d, t = HP["hidden"], HP["token"]
        self.body = nn.Linear(DIM, d)
        self.point = nn.Linear(CHANNELS, t)
        self.query = nn.Linear(d, t)
        self.inject = nn.Linear(t, d, bias=False)
        self.memory = nn.GRU(d, d, batch_first=True)
        self.read = nn.Linear(d, d)
        self.out = nn.Linear(d, 3*len(H))
        self.register_buffer("coast", torch.tensor([9*(1-.9**h)/h for h in H]))

    def forward(self, x):
        pose = x[..., :DIM]
        h = torch.tanh(self.body(pose))
        if self.mode in ("attention", "pool", "both"):
            tokens = x[..., DIM:].reshape(*x.shape[:2], TOKENS, CHANNELS)
            visible = tokens[..., 0]
            keys = torch.tanh(self.point(tokens))
            if self.mode == "pool":
                weights = visible / visible.sum(-1, keepdim=True).clamp(min=1)
            else:
                q = self.query(h)
                logits = (q.unsqueeze(-2)*keys).sum(-1) / math.sqrt(HP["token"])
                weights = logits.masked_fill(visible == 0, -1e4).softmax(-1)*visible
            context = (keys*weights.unsqueeze(-1)).sum(-2)
            h = h + self.inject(context)
        if self.mode in ("memory", "both"):
            h = h + self.memory(h)[0]
        out = self.out(torch.tanh(self.read(h))).unflatten(-1, (len(H), 3))
        # The residual is on the drag-only forecast, expressed in units of
        # mean velocity. Age scales the eventual conversion back to pixels.
        coast = pose[..., 16:18].unsqueeze(-2)*self.coast[:, None]
        return out[..., :2] + coast, F.softplus(out[..., 2]) + .004


def unpack(batch):
    y = batch[..., WIDTH:].unflatten(-1, (len(H), 3))
    return batch[..., :WIDTH], y[..., :2], y[..., 2]


def loss_fn(model, batch):
    x, y, mask = unpack(batch)
    mean, scale = model(x)
    delta = F.smooth_l1_loss(mean, y, reduction="none", beta=HP["beta"])
    # Separate uncertainty supervision. The scale head cannot reduce the
    # trajectory loss by increasing its predicted error.
    residual = (y[..., 1] - mean[..., 1].detach()).abs()
    calibration = F.smooth_l1_loss(scale, residual, reduction="none", beta=.05)
    error = .35*delta[..., 0] + delta[..., 1] + .16*calibration
    return ((error*mask).sum(-1)/mask.sum(-1).clamp(min=1)).sum()/mask[..., 0].sum()


@torch.no_grad()
def evaluate(model, data):
    total = torch.zeros(3, 6, len(H), dtype=torch.float64)
    for batch in data.split(HP["batch"]):
        x, y, valid = unpack(batch)
        pred, sigma = model(x)
        mult = 8*(torch.tensor(H) + x[..., 13:14]*18)
        err = (y-pred)*mult.unsqueeze(-1)
        coast = x[..., 16:18].unsqueeze(-2)*model.coast[:, None]
        coast_y = (y[..., 1]-coast[..., 1]).abs()*mult
        lateral = err[..., 1].abs()
        for j, mask in enumerate([valid, valid*x[..., 14:15], valid*(1-x[..., 14:15])]):
            for i, arr in enumerate([torch.ones_like(valid), lateral, err.norm(dim=-1),
                                     sigma*mult, coast_y, (lateral < 44).float()]):
                total[j, i] += (arr*mask).double().sum((0, 1))
    def one(u):
        return dict(count=u[0].long().tolist(),
                    **{k:(a/u[0].clamp(min=1)).tolist() for k, a in zip(
                        ["lateral", "distance", "scale", "coast", "within"], u[1:])})
    return {key:one(u) for key, u in zip(["all", "visible", "hidden"], total)}


def weights(model):
    return {k:v.detach().flatten().tolist() for k, v in model.named_parameters()}


@torch.no_grad()
def probes(model, tune):
    # Include one empty token set, partial sequences and long recurrent runs.
    data = tune[::max(1, len(tune)//8)][:8, :, :WIDTH].clone()
    data[0, :, DIM:] = 0
    mean, scale = model(data)
    result = []
    for i, n in enumerate([1, 2, 4, 8, 12, 17, 24, 32]):
        y = torch.cat([mean[i, :n], scale[i, :n, :, None]], -1)
        result.append({"x":data[i, :n].tolist(), "y":y.flatten(1).tolist()})
    return result


def train_one(mode, replica, train, tune, meta, smoke=False):
    seed = HP["seed"] + replica
    torch.manual_seed(seed)
    model = Forecast(mode)
    opt = torch.optim.AdamW(model.parameters(), lr=HP["lr"], weight_decay=.001)
    random = torch.Generator().manual_seed(seed+200)
    curve, start = [], time.monotonic()
    for epoch in range(1 if smoke else HP["epochs"]):
        if epoch == 8:
            opt.param_groups[0]["lr"] *= .3
        if epoch == 10:
            opt.param_groups[0]["lr"] *= .35
        total, seen = 0., 0
        for ix in torch.randperm(len(train), generator=random).split(HP["batch"]):
            batch = reflect(train[ix], torch.rand(len(ix), generator=random)<.5, meta["odd"])
            opt.zero_grad(set_to_none=True)
            loss = loss_fn(model, batch)
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), .8, error_if_nonfinite=True)
            opt.step()
            count = batch[..., WIDTH+2].sum().item()
            total += loss.item()*count
            seen += count
        curve.append(total/seen)
        print(mode, replica, epoch+1, round(curve[-1], 6), int(seen), round(time.monotonic()-start, 1), flush=True)
    model.eval()
    results = evaluate(model, tune)
    print(mode, "lateral", [round(n, 2) for n in results["all"]["lateral"]], flush=True)
    return dict(seed=seed, curve=curve, state=weights(model), report=results, probes=probes(model, tune))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("modes", nargs="+", choices=MODES)
    parser.add_argument("--replica", type=int, choices=[0, 1, 2], default=0)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--mixed", action="store_true")
    args = parser.parse_args()
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    tune, diag = load("tune")
    train, meta = load("regular" if args.smoke else "learn")
    parts = [meta]
    if args.mixed:
        assert not args.smoke
        reg, m = load("regular")
        train = torch.cat([train, reg])
        parts.append(m)
    if args.smoke:
        train, tune = train[:128], tune[:128]
    for mode in args.modes:
        fit = train_one(mode, args.replica, train, tune, meta, args.smoke)
        if args.smoke:
            continue
        tag = ("mixed-" if args.mixed else "") + f"{mode}-{args.replica}"
        out = ROOT/f"kepler-fit-{tag}.json"
        value = dict(mode=mode, hp=HP, data=parts, diagnostic=diag, **fit)
        temp = out.with_suffix(".tmp")
        temp.write_text(json.dumps(value, separators=(",", ":"), allow_nan=False)+"\n")
        temp.replace(out)


if __name__ == "__main__":
    main()
