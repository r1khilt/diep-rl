"""Predict the gain from switching tactics using only the pre-switch history."""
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
from model import ACTIONS, DIM, FEATURES, WIDTH, Pilot

ROOT = Path("runs/s7")
SEED = 1929900000
RECIPE = dict(width=32, rate=.002, batch=48, decay=.01, window=8)
EPOCHS = dict(smoke=2, pilot=18, train=10, scale=8)
LUFF = dict(smoke=2, pilot=18, train=10, scale=8, heavy=10, long=10)
METHODS = ("paired", "raw", "centered")


def examples(manifest):
    """Fail closed if the collected games differ from the JS-checked schedule."""
    seen = set()
    active = []
    for shard in manifest["shards"]:
        raw = (ROOT / (shard["name"] + ".json")).read_bytes()
        if sha256(raw).hexdigest() != shard["sha256"]:
            raise ValueError("Changed collection")
        p = json.loads(raw)
        if p["done"] is not True or p["hash"] != shard["hash"]:
            raise ValueError("Incomplete or wrong collection")
        for r in p["records"]:
            key = (r["seed"], r["seat"])
            if key in seen:
                raise ValueError("Repeated trial")
            seen.add(key)
            if r["at"] is None:
                if len(r["rows"]) != 1 or r["history"]:
                    raise ValueError("Malformed untriggered pilot")
                continue
            if len(r["rows"]) != ACTIONS:
                raise ValueError("Missing tactical choices")
            active.append((*key, r["history"], [v[0] for v in r["rows"]]))
    q = manifest["counts"]
    if len(seen) != q["records"] or len(active) != q["active"] or not active:
        raise ValueError("Wrong number of decisions")
    return sorted(active)


def arrays(rows):
    n, window = len(rows), RECIPE["window"]
    x = np.zeros((n, window, WIDTH), dtype=np.int8)
    end = np.zeros(n, dtype=np.int64)
    scores = np.zeros((n, ACTIONS), dtype=np.float32)
    for i, (_, _, frames, result) in enumerate(rows):
        if not 1 <= len(frames) <= window:
            raise ValueError("Invalid decision window")
        end[i] = len(frames)-1
        if len(result) != ACTIONS or not all(v in (-1, 0, 1) for v in result):
            raise ValueError("Invalid game result")
        scores[i] = result
        for t, encoded in enumerate(frames):
            v = np.frombuffer(base64.b64decode(encoded, validate=True), np.int8)
            if not FEATURES <= len(v) <= WIDTH or (len(v)-FEATURES) % DIM:
                raise ValueError("Invalid observation width")
            if (v < -120).any() or (v > 120).any() or (v[FEATURES::DIM] != 60).any():
                raise ValueError("Invalid packed objects")
            x[i, t, :len(v)] = v
    return tuple(map(torch.from_numpy, (x, end, scores)))


def objective(prediction, returns, method):
    # Unit margins use signed outcome units. A win replacing a loss is +2.
    error = prediction - returns
    if method == "paired":
        error = error[:, 1:] - error[:, :1]
    elif method == "centered":
        error = error - error.mean(-1, keepdim=True)
    elif method != "raw":
        raise ValueError("Unknown target")
    return error.square().mean()


def at_decision(model, x, end):
    # Right padding never reaches an earlier state in the unidirectional GRU.
    y, _, _ = model(x.float()/60)
    return y[torch.arange(len(y)), end]


def train(data, seed, method, variant, epochs):
    torch.manual_seed(seed)
    net = Pilot(variant, RECIPE["width"], prior=0.)
    optim = torch.optim.AdamW(net.parameters(), lr=RECIPE["rate"], weight_decay=RECIPE["decay"])
    x, end, y = data
    log = []
    for epoch in range(epochs):
        rate = RECIPE["rate"] * (1-.8*epoch/epochs)
        for group in optim.param_groups:
            group["lr"] = rate
        total = gain = 0.
        for idx in torch.randperm(len(x)).split(RECIPE["batch"]):
            optim.zero_grad(set_to_none=True)
            pred = at_decision(net, x[idx], end[idx])
            loss = objective(pred, y[idx], method)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            optim.step()
            total += loss.item()*len(idx)
            gain += (y[idx, pred.detach().argmax(-1)]-y[idx, 0]).sum().item()/2
        log.append(dict(mse=total/len(x), training_gain=gain/len(x)))
    return net.eval(), log


@torch.no_grad()
def probes(net, rows, data):
    indices = sorted(set([int(data[1].argmin()), int(data[1].argmax())] +
                         np.linspace(0, len(rows)-1, min(14, len(rows)), dtype=int).tolist()))
    pred = at_decision(net, data[0][indices], data[1][indices])
    return [dict(history=rows[j][2], values=pred[i].tolist()) for i, j in enumerate(indices)]


def run(args):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    epochs = LUFF if args.family == "luff" else EPOCHS
    seed = 1959000000 if args.family == "luff" else SEED
    if args.stage not in epochs:
        raise ValueError("Only training partitions can be fitted")
    raw = (ROOT / f"{args.family}-{args.stage}-manifest.json").read_bytes()
    manifest = json.loads(raw)
    if (manifest["stage"] != args.stage or len(manifest["names"]) != ACTIONS
            or any(not r["name"].startswith(f"breakwater-{args.family}-{args.stage}-")
                   for r in manifest["shards"])):
        raise ValueError("Wrong manifest")
    rows = examples(manifest)
    data = arrays(rows)
    for method in args.methods:
        for i in range(args.start, args.start+args.count):
            dest = ROOT / f"{args.family}-{args.stage}-{args.variant}-{method}-{i}.json"
            if dest.exists():
                raise FileExistsError(dest)
            before = time.monotonic()
            model, history = train(data, seed+i, method, args.variant, epochs[args.stage])
            packet = dict(stage=args.stage, method=method, variant=args.variant, seed=seed+i,
                          manifest=sha256(raw).hexdigest(), recipe=RECIPE, version=str(torch.__version__),
                          history=history, net=model.export(8), probes=probes(model, rows, data))
            temp = dest.with_suffix(".part")
            temp.write_text(json.dumps(packet, allow_nan=False, separators=(",", ":")))
            temp.replace(dest)
            print(dest.name, history[-1], round(time.monotonic()-before, 2), "s", flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("stage", choices=LUFF)
    p.add_argument("--family", choices=["tandem", "luff"], default="tandem")
    p.add_argument("--variant", choices=["both", "gru", "attention", "mlp"], default="both")
    p.add_argument("--methods", choices=METHODS, nargs="+", default=METHODS)
    p.add_argument("--start", type=int, default=0, choices=range(32))
    p.add_argument("--count", type=int, default=2, choices=range(1, 9))
    run(p.parse_args())
