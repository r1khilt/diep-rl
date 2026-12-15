"""Policy improvement from paired, single-deviation simulator rollouts."""
import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "gust"))
import fit

EPOCHS = dict(rollpilot=20, rollhard=12, rollfirst=12, rolllate=12)
METHODS = dict(Flat=("mlp", "paired"), Eye=("attention", "paired"),
               State=("gru", "paired"), Joint=("both", "paired"),
               Layers=("depth", "paired"), Finish=("both", "shaped"),
               Greedy=("both", "policy"))
SEED = 2007775000
RECIPE = dict(width=32, batch=48, rate=.0025, penalty=.005, value=.08,
              duration=.08, health=.1, temperature=.2, anchoring=.012)


def records(manifest):
    """Keep just one copy of the pre-action history and sort labels by action."""
    rows = []
    seen = set()
    for shard in manifest["shards"]:
        raw = (fit.ROOT / (shard["name"] + ".json")).read_bytes()
        if sha256(raw).hexdigest() != shard["sha256"]:
            raise ValueError("Different shard bytes")
        p = json.loads(raw)
        if p["hash"] != shard["hash"] or p["done"] is not True:
            raise ValueError("Invalid collection")
        for seed, seat, group in p["records"]:
            if (seed, seat) in seen:
                raise ValueError("Duplicate start and seat")
            seen.add((seed, seat))
            if any(q[1] for q in group[0]["rows"]):
                raise ValueError("Anchor policy was changed")
            if len(group) == 1:
                continue
            if len(group) != fit.ACTIONS:
                raise ValueError("Incomplete counterfactuals")
            at, = [i for i, r in enumerate(group[1]["rows"]) if r[1]]
            prefix = group[0]["rows"][:at+1]
            scores = {}
            for g in group:
                t = g["rows"]
                if t[:at] != prefix[:at] or t[at][:1]+t[at][2:] != prefix[-1][:1]+prefix[-1][2:]:
                    raise ValueError("Different pre-action trajectory")
                if any(r[1] for r in t[at+1:]):
                    raise ValueError("Continuation diverged from pilot")
                k, z = t[at][1], g["result"]
                # Shaping is confined to an ablation. The primary target
                # cares only about winning, tying or losing at the limit.
                if z:
                    bonus = z*RECIPE["duration"]*(1-g["ticks"]/1500)
                else:
                    a, b = g["hp"]
                    bonus = RECIPE["health"]*(a-b)/max(a+b, 1)
                scores[k] = (z, z+bonus)
            rows.append((seed, seat, [r[3] for r in prefix],
                         [scores[k] for k in range(fit.ACTIONS)]))
    if not rows or len(rows) != manifest["counts"]["active"]:
        raise ValueError("Unexpected collection size")
    return sorted(rows)


def tensors(rows):
    length = torch.tensor([len(x) for _, _, x, _ in rows])
    x = np.zeros((len(rows), int(length.max()), fit.WIDTH), np.int8)
    for i, (_, _, seq, _) in enumerate(rows):
        for j, packed in enumerate(seq):
            a = np.frombuffer(base64.b64decode(packed, validate=True), np.int8)
            if not fit.FEATURES <= len(a) <= fit.WIDTH or (len(a)-fit.FEATURES) % fit.DIM:
                raise ValueError("Invalid camera input")
            x[i, j, :len(a)] = a
    y = torch.tensor([r[3] for r in rows], dtype=torch.float32)
    return torch.from_numpy(x), length-1, y


def objective(logits, value, targets, method):
    z = targets[:, :, int(method == "shaped")]
    advantage = z-z[:, :1]
    prediction = logits-logits[:, :1]
    # Every action is tried for every eligible decision. No importance
    # weighting or bootstrap is needed to evaluate this one policy step.
    if method == "policy":
        pi = (logits / RECIPE["temperature"]).softmax(-1)
        policy = -(pi*advantage).sum(-1).mean() + RECIPE["anchoring"]*(1-pi[:, 0]).mean()
    else:
        policy = (prediction[:, 1:]-advantage[:, 1:]).square().mean()
    anchor = (z[:, 0]-value).square().mean()
    total = policy + RECIPE["value"]*anchor + RECIPE["penalty"]*logits.square().mean()
    return total, torch.stack([total, policy, anchor]).detach()


def self_check():
    for method in ("paired", "policy", "shaped"):
        v = torch.zeros(2)
        q = torch.zeros(2, 11, requires_grad=True)
        z = torch.zeros(2, 11, 2)
        z[:, 4], z[:, 2] = 1, -1
        loss, stats = objective(q, v, z, method)
        loss.backward()
        assert (q.grad[:, 4] < 0).all() and (q.grad[:, 2] > 0).all()
        assert torch.equal(stats, objective(q, v+1, z+1, method)[1])


def train(data, variant, method, seed, epochs):
    torch.manual_seed(seed)
    net = fit.Pilot(variant, RECIPE["width"], prior=0)
    opt = torch.optim.AdamW(net.parameters(), lr=RECIPE["rate"], weight_decay=.001)
    order = torch.Generator().manual_seed(seed ^ 0x1681E)
    history = []
    x, index, y = data
    for epoch in range(epochs):
        for g in opt.param_groups:
            g["lr"] = RECIPE["rate"]*(1-.85*epoch/max(1, epochs-1))
        metrics = torch.zeros(3)
        for ids in torch.randperm(len(x), generator=order).split(RECIPE["batch"]):
            opt.zero_grad(set_to_none=True)
            t = index[ids]
            batch = x[ids, :int(t.max())+1].float()/60
            q, v, _ = net(batch)
            ix = (torch.arange(len(ids)), t)
            loss, row = objective(q[ix], v[ix], y[ids], method)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            opt.step()
            metrics += row*len(ids)/len(x)
        history.append(dict(zip(["loss", "policy", "value"], metrics.tolist())))
    return net.eval(), history


@torch.no_grad()
def parity(net, rows, data):
    x, index, _ = data
    ids = [int(index.argmax()), int(index.argmin())] + list(range(0, len(x), max(1, len(x)//10)))[:10]
    out = []
    for i in ids:
        logits, value, _ = net(x[i:i+1, :index[i]+1].float()/60)
        out.append(dict(x=rows[i][2], logits=logits[0].tolist(), value=value[0].tolist()))
    return out


def main():
    args = argparse.ArgumentParser()
    args.add_argument("stage", choices=EPOCHS)
    args.add_argument("--models", nargs="+", choices=METHODS, default=list(METHODS))
    opts = args.parse_args()
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    self_check()
    stage = opts.stage
    subprocess.run(["node", "--single-threaded", "--single-threaded-gc",
                    "season7/rollout/data.js", "verify", stage], check=True)
    raw = (fit.ROOT / f"gust-{stage}-manifest.json").read_bytes()
    manifest = json.loads(raw)
    rows = records(manifest)
    data = tensors(rows)
    for label in opts.models:
        variant, method = METHODS[label]
        for i in range(2 if stage == "rollpilot" else 3):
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
            net, history = train(data, variant, method, seed, epochs)
            packet = dict(**settings, history=history, net=net.export(manifest["stride"]),
                          probe=parity(net, rows, data))
            tmp = dest.with_suffix(".tmp")
            tmp.write_text(json.dumps(packet, separators=(",", ":"), allow_nan=False))
            tmp.replace(dest)
            print(label, i, history[-1], flush=True)


if __name__ == "__main__":
    main()
