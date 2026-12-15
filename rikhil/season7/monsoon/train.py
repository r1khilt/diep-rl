"""Fit matched multi-horizon motion models using only the delivered camera."""
from hashlib import sha256
import json
from pathlib import Path
import torch
from torch import nn

ROOT = Path("runs/s7")
SEED = 1794500000
HP = dict(epochs=14, batch=512, rate=.0025, hidden=48, trials=2)


def read_samples(meta, part):
    record = meta["parts"][part]
    raw = bytearray((ROOT/f"monsoon-{part}.bin").read_bytes())
    assert sha256(raw).hexdigest() == record["sha256"]
    data = torch.frombuffer(raw, dtype=torch.float32).reshape(record["n"], record["columns"])
    assert data.isfinite().all()
    x = data[:, :meta["width"]].contiguous()
    y = data[:, meta["width"]:].reshape(len(data), len(meta["horizons"]), 3)
    assert ((y[:, :, 2] == 0) | (y[:, :, 2] == 1)).all() and y[:, 0, 2].all()
    return x, y[:, :, :2].contiguous(), y[:, :, 2].contiguous()


def augment(x, y, odd, flags):
    # Reflect the whole history about the current line of sight.
    sign = torch.where(flags, -1., 1.)
    r, z = x.clone(), y.clone()
    r[:, odd] *= sign[:, None]
    z[:, :, 1] *= sign[:, None]
    return r, z


def objective(pred, truth, mask):
    # The farther horizons are not always visible. Normalize within row
    # so longer observations do not receive more weight just for surviving.
    error = nn.functional.smooth_l1_loss(pred, truth, reduction="none", beta=.13)
    loss = (error[:, :, 0]*.35 + error[:, :, 1]) * mask
    return (loss.sum(-1) / mask.sum(-1)).mean()


def predictor(in_dim, n):
    h = HP["hidden"]
    return nn.Sequential(nn.Linear(in_dim, h), nn.Tanh(), nn.Linear(h, h),
                         nn.Tanh(), nn.Linear(h, 2*n), nn.Unflatten(1, (n, 2)))


@torch.no_grad()
def assess(pred, truth, mask, horizons):
    error = (pred-truth) * (8*torch.tensor(horizons)[None, :, None])
    def scores(x):
        return ((x * mask).sum(0) / mask.sum(0)).tolist()
    return dict(count=mask.sum(0).long().tolist(), distance=scores(error.norm(dim=-1)),
                lateral=scores(error[:, :, 1].abs()), forward=scores(error[:, :, 0].abs()))


def fit(meta, data, mode, seed):
    x, y, mask = data
    torch.manual_seed(seed)
    order = torch.Generator().manual_seed(seed+100)
    # Equal capacity and training budget. Zero the older frames for the
    # two-frame control, keeping position and the most recent velocities.
    model = predictor(x.size(1), y.size(1))
    opt = torch.optim.AdamW(model.parameters(), lr=HP["rate"], weight_decay=.001)
    history = []
    for e in range(HP["epochs"]):
        if e == 10:
            opt.param_groups[0]["lr"] *= .25
        total = 0.
        for ids in torch.randperm(len(x), generator=order).split(HP["batch"]):
            u, v = augment(x[ids], y[ids], meta["odd"], torch.rand(len(ids), generator=order)<.5)
            if mode == "short":
                u[:, 13:] = 0.
            loss = objective(model(u), v, mask[ids])
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1., error_if_nonfinite=True)
            opt.step()
            total += loss.item()*len(ids)
        history.append(total/len(x))
    print(mode, seed, round(history[0], 5), round(history[-1], 5), flush=True)
    weights = [dict(w=layer.weight.detach().flatten().tolist(), b=layer.bias.detach().tolist())
               for layer in model if isinstance(layer, nn.Linear)]
    return model.eval(), dict(seed=seed, history=history, weights=weights)


def main():
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    meta = json.loads((ROOT/"monsoon-features.json").read_bytes())
    horizon = meta["horizons"]
    train = read_samples(meta, "train")
    models, archive = {}, {}
    for mode in ["short", "long"]:
        pairs = [fit(meta, train, mode, SEED+i) for i in range(HP["trials"])]
        models[mode] = [m for m, _ in pairs]
        archive[mode] = [a for _, a in pairs]
    reports, probes = {}, []
    with torch.no_grad():
        for k in ["val", "fresh"]:
            x, y, valid = read_samples(meta, k)
            report = reports[k] = {}
            speed = x[:, None, 8:10]
            report["constant"] = assess(speed, y, valid, horizon)
            coast = torch.tensor([9*(1-.9**h)/h for h in horizon])[None, :, None]
            report["coast"] = assess(speed*coast, y, valid, horizon)
            for key, nets in models.items():
                u = x.clone()
                if key == "short":
                    u[:, 13:] = 0.
                pred = torch.stack([net(u) for net in nets]).mean(0)
                report[key] = assess(pred, y, valid, horizon)
                for i in range(0, len(x), max(1, len(x)//12)):
                    probes.append(dict(mode=key, x=x[i].tolist(), y=pred[i].flatten().tolist()))
            for key in report:
                print(k, key, [round(v, 2) for v in report[key]["lateral"]], flush=True)
    output = dict(meta=meta, hp=HP, models=archive, reports=reports, probes=probes)
    dest = Path("season7/monsoon/fit.json")
    dest.write_text(json.dumps(output, separators=(",", ":"), allow_nan=False)+"\n")


if __name__ == "__main__":
    main()
