"""Fit a stopping rule on every feasible handoff of each camera trajectory."""
import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import sys
import time

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "memory"))
from model import Pilot, WIDTH, FEATURES, DIM

ROOT = Path("runs/s7")
SEED = 2069000000
RECIPE = dict(width=32, rate=.0025, batch=48, decay=.01, window=6, warmup=2)
EPOCHS = dict(smoke=3, pilot=18, train=12, fast=12)
METHODS = ("myopic", "fitted", "direct")


def examples(stage, manifest):
    if stage not in EPOCHS or manifest["stage"] != stage:
        raise ValueError("Wrong training partition")
    rows, seen = [], set()
    for i, item in enumerate(manifest["shards"]):
        if item["name"] != f"breakwater-relay-{stage}-{i}":
            raise ValueError("Unexpected training shard")
        raw = (ROOT / (item["name"] + ".json")).read_bytes()
        if sha256(raw).hexdigest() != item["sha256"]:
            raise ValueError("Training data changed")
        p = json.loads(raw)
        if not p["done"] or p["hash"] != item["hash"]:
            raise ValueError("Incomplete or unrelated run")
        for r in p["records"]:
            key = (r["seed"], r["seat"])
            if key in seen:
                raise ValueError("Repeated seat")
            seen.add(key)
            h = r["history"]
            if len(r["rows"]) != len(h) + 1:
                raise ValueError("Missing continuation")
            if h:
                rows.append((*key, [x[1] for x in h], [a[0] for a in r["rows"]]))
    q = manifest["counts"]
    if not rows or len(rows) != q["active"] or len(seen) != q["records"]:
        raise ValueError("Wrong opening count")
    if sum(len(x[2]) for x in rows) != q["frames"]:
        raise ValueError("Wrong offer count")
    return sorted(rows)


def arrays(rows):
    n, k = len(rows), RECIPE["window"]
    x = np.zeros((n, k, WIDTH), dtype=np.int8)
    mask = np.zeros((n, k), dtype=bool)
    gain = np.zeros((n, k), dtype=np.float32)
    for i, (_, _, h, reward) in enumerate(rows):
        if not 1 <= len(h) <= k or len(h)+1 != len(reward) or any(a not in (-1, 0, 1) for a in reward):
            raise ValueError("Malformed offers or outcome")
        for j, s in enumerate(h):
            v = np.frombuffer(base64.b64decode(s, validate=True), dtype=np.int8)
            if not FEATURES <= len(v) <= WIDTH or (len(v)-FEATURES) % DIM:
                raise ValueError("Invalid frame length")
            if (v < -120).any() or (v > 120).any() or (v[FEATURES::DIM] != 60).any():
                raise ValueError("Malformed observation")
            if v[29] or not np.isin(v[30:40], [0, 60]).all() or v[30:40].sum() != 60:
                raise ValueError("Missing proposal")
            x[i, j, :len(v)] = v
            mask[i, j] = True
            gain[i, j] = (reward[j+1] - reward[0]) / 2
    return tuple(map(torch.from_numpy, (x, mask, gain)))


def evaluate(prob, mask, gain):
    """Exact gain and probability of reaching every possible stopping point."""
    p = torch.where(mask, prob, 0.)
    reach = torch.cat([torch.ones_like(p[:, :1]), (1.-p).cumprod(1)[:, :-1]], 1)
    return (reach*p*gain).sum(1), reach


def targets(accept, mask, gain):
    """Gain over the current continuation rule, including never taking over."""
    after = torch.zeros_like(gain[:, 0])
    advantages = []
    for i in reversed(range(gain.size(1))):
        advantages.append(gain[:, i] - after)
        after = torch.where(mask[:, i] & accept[:, i], gain[:, i], after)
    return torch.stack(advantages[::-1], 1)


def objective(logits, mask, gain, method, temperature):
    if method == "direct":
        h = logits / temperature
        prob = h.sigmoid()
        exact, reach = evaluate(prob, mask, gain)
        # Relative entropy to an even choice at each reachable opportunity.
        entropy = torch.nn.functional.softplus(h) - h*prob
        penalty = (reach*mask*(np.log(2.)-entropy)).sum(1)
        return (-exact + .004*penalty).mean()
    if method == "myopic":
        target = gain
    elif method == "fitted":
        target = targets(logits.detach() > 0., mask, gain)
    else:
        raise ValueError("Unknown objective")
    return (logits-target).square()[mask].mean()


def predict(net, packed):
    y, _, _ = net(packed.float()/60.)
    return y[:, :, 1]-y[:, :, 0]


def train(data, seed, method, variant, epochs):
    torch.manual_seed(seed)
    net = Pilot(variant, RECIPE["width"], prior=0.)
    optim = torch.optim.AdamW(net.parameters(), lr=RECIPE["rate"], weight_decay=RECIPE["decay"])
    x, mask, gain = data
    history = []
    for epoch in range(epochs):
        for g in optim.param_groups:
            g["lr"] = RECIPE["rate"]*(1-.8*epoch/epochs)
        loss_sum = score = 0.
        mode = "myopic" if epoch < RECIPE["warmup"] else method
        for ix in torch.randperm(len(x)).split(RECIPE["batch"]):
            optim.zero_grad(set_to_none=True)
            logits = predict(net, x[ix])
            loss = objective(logits, mask[ix], gain[ix], mode, .35-.22*epoch/epochs)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            optim.step()
            loss_sum += loss.item()*len(ix)
            value, _ = evaluate((logits.detach() > 0.).float(), mask[ix], gain[ix])
            score += value.sum().item()
        history.append(dict(loss=loss_sum/len(x), active_gain=score/len(x)))
    return net.eval(), history


@torch.no_grad()
def probes(model, rows, x):
    lengths = [len(q[2]) for q in rows]
    indices = sorted(set([int(np.argmin(lengths)), int(np.argmax(lengths))] +
                         np.linspace(0, len(rows)-1, min(16, len(rows)), dtype=int).tolist()))
    y = predict(model, x[indices])
    return [dict(history=rows[i][2], logits=y[k, :lengths[i]].tolist()) for k, i in enumerate(indices)]


def run(args):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    raw = (ROOT / f"relay-{args.stage}-manifest.json").read_bytes()
    rows = examples(args.stage, json.loads(raw))
    data = arrays(rows)
    for method in METHODS:
        for i in range(args.start, args.start+args.count):
            dest = ROOT / f"relay-{args.stage}-{args.variant}-{method}-{i}.json"
            if dest.exists():
                raise FileExistsError(dest)
            start = time.monotonic()
            model, history = train(data, SEED+i, method, args.variant, EPOCHS[args.stage])
            packet = dict(stage=args.stage, method=method, variant=args.variant, seed=SEED+i,
                          manifest=sha256(raw).hexdigest(), recipe=RECIPE, version=str(torch.__version__),
                          history=history, net=model.export(RECIPE["window"]), probes=probes(model, rows, data[0]))
            temp = dest.with_suffix(".part")
            temp.write_text(json.dumps(packet, allow_nan=False, separators=(",", ":")))
            temp.replace(dest)
            print(dest.name, history[-1], round(time.monotonic()-start, 2), "s", flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("stage", choices=EPOCHS)
    p.add_argument("--variant", choices=["both", "gru", "attention", "mlp"], default="both")
    p.add_argument("--start", type=int, default=0, choices=range(32))
    p.add_argument("--count", type=int, default=2, choices=range(1, 9))
    run(p.parse_args())
