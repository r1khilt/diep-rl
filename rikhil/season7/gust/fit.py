"""Fit recurrent tactical action values on complete, matched offline trajectories."""
import argparse
import base64
import copy
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import time

import numpy as np
import torch
from torch.nn import functional as F

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "memory"))
from model import Pilot, WIDTH, FEATURES, DIM, ACTIONS

ROOT = Path("runs/s7")
SEED = 1729900000
RECIPE = dict(width=32, warmup=3, batch=24, rate=.002, trace=.7, penalty=.025, contrast=.12)
EPOCHS = dict(smoke=4, pilot=12, train=9, league=7, trimcheck=4, trim=12, trimlarge=9,
              knotcheck=4, knot=12, knotlarge=10, knotwide=8,
              skiffcheck=4, skiff=12, skiffscale=9)


def read_groups(manifest):
    """Return nonempty groups sorted by layout and seat, regardless of shard order."""
    size = manifest["group"]
    seen = set()
    groups = []
    for shard in manifest["shards"]:
        path = ROOT / (shard["name"] + ".json")
        raw = path.read_bytes()
        if sha256(raw).hexdigest() != shard["sha256"]:
            raise ValueError("Shard digest mismatch")
        packet = json.loads(raw)
        if packet["hash"] != shard["hash"] or packet["done"] is not True:
            raise ValueError("Wrong schedule or unfinished collection")
        for seed, seat, group in packet["records"]:
            if (seed, seat) in seen:
                raise ValueError("Unexpected duplicate layout and seat")
            seen.add((seed, seat))
            if len(group) == 1 and not group[0]["rows"]:
                continue
            if len(group) != size or any(not g["rows"] for g in group):
                raise ValueError("Missing matched trajectory")
            groups.append((seed, seat, [(g["result"], g["rows"]) for g in group]))
    if len(groups) != manifest["counts"]["active"]:
        raise ValueError("Unexpected number of matched groups")
    return sorted(groups)


def arrays(groups):
    """Preserve int8 quantization and expand only minibatches to floats."""
    n, k = len(groups), len(groups[0][2])
    t = max(len(q) for _, _, rows in groups for _, q in rows)
    x = np.zeros((n, k, t, WIDTH), np.int8)
    action = np.zeros((n, k, t), np.int64)
    phi = np.zeros((n, k, t), np.float32)
    final = np.zeros((n, k), np.float32)
    mask = np.zeros((n, k, t), bool)
    for i, (_, _, rows) in enumerate(groups):
        for j, (score, history) in enumerate(rows):
            final[i, j] = score
            for h, (_, a, p, encoded) in enumerate(history):
                v = np.frombuffer(base64.b64decode(encoded, validate=True), np.int8)
                if not FEATURES <= len(v) <= WIDTH or (len(v)-FEATURES) % DIM:
                    raise ValueError("Invalid packed observation")
                x[i, j, h, :len(v)] = v
                action[i, j, h] = a
                phi[i, j, h] = p * 1.e-5
                mask[i, j, h] = True
    if (not np.all(x[:, :, 0] == x[:, :1, 0]) or np.any(action[:, 0]) or
            not np.all(phi[:, :, 0] == phi[:, :1, 0])):
        raise ValueError("Matched initial states or pilot changed")
    return tuple(map(torch.from_numpy, (x, action, phi, final, mask)))


def batch(data, indices):
    x, action, phi, final, mask = (a[indices] for a in data)
    n = int(mask.sum(-1).max())
    flat = lambda a: a[:, :, :n].flatten(0, 1)
    return flat(x).float()/60, flat(action), flat(phi), final.flatten(), flat(mask)


def dueling(policy, value):
    return value[..., None] + policy - policy.mean(-1, keepdim=True)


def choices(q, actions):
    return q.gather(-1, actions[..., None]).squeeze(-1)


@torch.no_grad()
def returns(phi, final, mask, actions, online=None, target=None, trace=.7):
    """Undiscounted potential differences with a zero terminal potential.

    The online network picks a greedy action. The lagged evaluator prices it.
    The multi-step correction stops after the next off-policy action. For a
    deterministic greedy target this is the binary Retrace coefficient.
    """
    mc = (final[:, None] - phi) * mask
    if online is None:
        return mc
    if target is None or not 0 <= trace <= 1:
        raise ValueError("Need target network and a valid trace coefficient")
    greedy = online.argmax(-1)
    future = choices(target, greedy)
    out = mc.clone()
    for i in range(mask.size(1)-2, -1, -1):
        j = i + 1
        v = future[:, j]
        correction = trace * (greedy[:, j] == actions[:, j]) * (out[:, j]-v)
        td = phi[:, j] - phi[:, i] + v + correction
        # Clip the unshaped estimate to the known range of terminal returns.
        td = (td + phi[:, i]).clamp(-1, 1) - phi[:, i]
        out[:, i] = torch.where(mask[:, j], td, mc[:, i])
    return out


def loss(net, frozen, b, group, recipe):
    x, a, phi, final, mask = b
    q = dueling(*net(x)[:2])
    with torch.no_grad():
        lagged = dueling(*frozen(x)[:2]) if frozen is not None else None
        goal = returns(phi, final, mask, a, q.detach() if lagged is not None else None,
                       lagged, recipe["trace"])
    pred = choices(q, a)
    error = F.smooth_l1_loss(pred[mask], goal[mask], beta=.6)
    cql = (.25*torch.logsumexp(4*q[mask], -1) - pred[mask]).mean()
    # In each group the first decision shares a camera history. Compare its
    # relative value only across those siblings, with one shared pilot.
    center = lambda v: v[:, :1] - v[:, 1:]
    delta = lambda t: center(t[:, 0].reshape(-1, group))
    first = F.smooth_l1_loss(delta(pred), delta(goal), beta=.8)
    total = error + recipe["penalty"]*cql + recipe["contrast"]*first
    with torch.no_grad():
        rate = (q.argmax(-1)[mask] == 0).float().mean()
    return total, torch.stack((total.detach(), error.detach(), cql.detach(), first.detach(), rate))


def train(data, group, method, seed, epochs, variant="both", recipe=RECIPE):
    if method not in ("mc", "retrace"):
        raise ValueError("Unknown value target")
    torch.manual_seed(seed)
    net = Pilot(variant, recipe["width"], prior=0)
    opt = torch.optim.AdamW(net.parameters(), lr=recipe["rate"], weight_decay=.001)
    history = []
    n = len(data[0])
    order = torch.Generator().manual_seed(seed ^ 0x234DFE)
    for e in range(epochs):
        frozen = (copy.deepcopy(net).eval().requires_grad_(False)
                  if method == "retrace" and e >= recipe["warmup"] else None)
        for g in opt.param_groups:
            g["lr"] = recipe["rate"] * (1-.8*e/max(1, epochs-1))
        metrics = torch.zeros(5)
        for indices in torch.randperm(n, generator=order).split(recipe["batch"]):
            opt.zero_grad(set_to_none=True)
            objective, values = loss(net, frozen, batch(data, indices), group, recipe)
            objective.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            opt.step()
            metrics += len(indices) * values / n
        history.append(dict(zip(("loss", "value", "conservative", "contrast", "defer"), metrics.tolist())))
        print(method, variant, seed, e+1, "loss", round(metrics[0].item(), 4),
              "defer", round(metrics[-1].item(), 4), flush=True)
    return net.eval(), history


@torch.no_grad()
def parity(net, groups, data):
    # Sample the longest history, a short history, and independent groups.
    lengths = data[-1].sum(-1)
    flat = lengths.flatten()
    ids = [int(flat.argmax()), int(flat.argmin())] + list(range(2, len(flat), max(1, len(flat)//10)))[:10]
    rows = []
    for k in ids:
        i, j = divmod(k, lengths.size(1))
        seq = groups[i][2][j][1]
        x = data[0][i, j, :len(seq)].float().unsqueeze(0)/60
        logits, value, _ = net(x)
        rows.append(dict(x=[s[3] for s in seq], logits=logits[0].tolist(), value=value[0].tolist()))
    return rows


def run(args):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    stage = args.stage
    subprocess.run(["node", "--v8-pool-size=1", "--single-threaded-gc",
                    "season7/skiff/data.js" if stage.startswith("skiff") else
                    "season7/knot/data.js" if stage.startswith("knot") else
                    "season7/trim/data.js" if stage.startswith("trim") else "season7/gust/data.js",
                    "verify", stage], check=True)
    raw = (ROOT / ("gust-"+stage+"-manifest.json")).read_bytes()
    m = json.loads(raw)
    groups = read_groups(m)
    data = arrays(groups)
    if int(data[-1].sum()) != m["counts"]["decisions"]:
        raise ValueError("Decision total differs")
    for fit in range(args.start, args.start + args.count):
        seed = SEED + fit
        for method in args.methods:
            path = ROOT / f"gust-{stage}-{args.variant}-{method}-{fit}.json"
            if path.exists():
                raise ValueError("Existing fit, use another index")
            before = time.monotonic()
            net, history = train(data, m["group"], method, seed, EPOCHS[stage], args.variant)
            packet = dict(stage=stage, method=method, variant=args.variant, seed=seed,
                          manifest=sha256(raw).hexdigest(), recipe=RECIPE, version=str(torch.__version__),
                          history=history, net=net.export(m["stride"]), probe=parity(net, groups, data))
            temp = path.with_suffix(".part")
            temp.write_text(json.dumps(packet, separators=(",", ":"), allow_nan=False))
            temp.replace(path)
            print(path, round(time.monotonic()-before, 2), "seconds", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=EPOCHS)
    parser.add_argument("--methods", nargs="+", choices=("mc", "retrace"), default=["mc", "retrace"])
    parser.add_argument("--variant", choices=("both", "mlp", "attention", "gru"), default="both")
    parser.add_argument("--start", type=int, default=0, choices=range(32))
    parser.add_argument("--count", type=int, default=1, choices=range(1, 9))
    run(parser.parse_args())
