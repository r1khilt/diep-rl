"""Two-decision policy improvement with exact counterfactual continuations."""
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
from model import DIM, FEATURES, WIDTH, Pilot

ROOT = Path("runs/s7")
EPOCHS = {"pilot": 16, "train": 10}
SETTINGS = dict(width=24, length=6, lr=.0025, batch=48, decay=.02,
                health=.18, entropy=.045, folds=3)
SEED = 2129000000


def unpack(r):
    """Recover all nine returns, repeating a result for unreachable choices."""
    history, rows = r["history"], r["rows"]
    if len(history) != 4 or history[0] is None:
        raise ValueError("Expected one initial decision and three continuations")
    y = np.zeros((3, 3), dtype=np.float32)
    cursor = 0
    for i, node in enumerate(history[1:]):
        width = 1 if node is None else 3
        if cursor + width > len(rows):
            raise ValueError("Missing leaf")
        for j in range(3):
            result, ticks, hp = rows[cursor + (j if width > 1 else 0)]
            if (result not in (-1, 0, 1) or abs(hp) > 1000 or
                    ticks <= (node or history[0])[0]):
                raise ValueError("Invalid result or decision time")
            y[i, j] = result + SETTINGS["health"] * hp / 1000
        cursor += width
    if cursor != len(rows):
        raise ValueError("Unexpected extra leaf")
    return y


def examples(m):
    if m["stage"] not in EPOCHS:
        raise ValueError("Only the two training schedules are eligible")
    seen, active = set(), []
    for i, s in enumerate(m["shards"]):
        name = f"breakwater-fjord-{m['stage']}-{i}"
        if s["name"] != name:
            raise ValueError("Unexpected shard order")
        raw = (ROOT / (name + ".json")).read_bytes()
        if sha256(raw).hexdigest() != s["sha256"]:
            raise ValueError("Corrupt shard")
        p = json.loads(raw)
        if not p["done"] or p["hash"] != s["hash"]:
            raise ValueError("Mismatched collection")
        for r in p["records"]:
            key = r["seed"], r["seat"]
            if key in seen or r["seat"] not in (0, 1):
                raise ValueError("Duplicate start or invalid seat")
            seen.add(key)
            if not r["history"]:
                if len(r["rows"]) != 1:
                    raise ValueError("Branches without an initial decision")
                continue
            active.append((*key, r["history"], unpack(r)))
    counts = m["counts"]
    if (len(seen) != counts["openings"] or len(active) != counts["decisions"]
            or any((s, 1 - i) not in seen for s, i in seen)):
        raise ValueError("Unmatched collection")
    return sorted(active)


def frames(nodes):
    x = np.zeros((len(nodes), SETTINGS["length"], WIDTH), dtype=np.int8)
    ends = np.zeros(len(nodes), dtype=np.int64)
    mask = np.zeros(len(nodes), dtype=bool)
    for i, node in enumerate(nodes):
        if node is None:
            continue
        _, seq = node
        if not 1 <= len(seq) <= SETTINGS["length"]:
            raise ValueError("Bad history length")
        mask[i] = True
        ends[i] = len(seq) - 1
        for t, b in enumerate(seq):
            v = np.frombuffer(base64.b64decode(b, validate=True), np.int8)
            if not FEATURES <= len(v) <= WIDTH or (len(v) - FEATURES) % DIM:
                raise ValueError("Bad frame width")
            x[i, t, :len(v)] = v
    return torch.from_numpy(x).float().div_(60), torch.from_numpy(ends), torch.from_numpy(mask)


def fold_ids(seeds):
    # Assign whole layouts to a fold. Keep seats and all actions together.
    layouts = sorted(set(seeds))
    if len(layouts) < SETTINGS["folds"]:
        raise ValueError("Not enough layouts for cross-fitting")
    order = np.random.default_rng(SEED).permutation(len(layouts))
    mapping = {s: int(k) % SETTINGS["folds"] for s, k in zip(layouts, order)}
    return torch.tensor([mapping[s] for s in seeds])


def logits(net, data, idx):
    x, end, _ = data
    scores = net(x[idx])[0]
    return scores[torch.arange(len(idx)), end[idx], :3]


def center(x):
    return x - x.mean(-1, keepdim=True)


def expectation(early, late, y):
    """Exact finite-horizon expectation over both categorical actions."""
    p = early.softmax(-1)
    q = late.softmax(-1)
    return (p * (q * y).sum(-1)).sum(-1)


def loss_control(pred, y):
    return (center(pred) - center(y)).square().mean()


def train(variant, seed, epochs, data, target, indices=None):
    torch.manual_seed(seed)
    policy = Pilot(variant, SETTINGS["width"], prior=0.)
    opt = torch.optim.AdamW(policy.parameters(), lr=SETTINGS["lr"], weight_decay=SETTINGS["decay"])
    ids = data[2].nonzero().flatten() if indices is None else indices
    if len(ids) == 0:
        raise ValueError("Empty training partition")
    log = []
    for epoch in range(epochs):
        for param in opt.param_groups:
            param["lr"] = SETTINGS["lr"] * (1 - .8 * epoch / epochs)
        total = 0.
        for b in ids[torch.randperm(len(ids))].split(SETTINGS["batch"]):
            opt.zero_grad(set_to_none=True)
            loss = loss_control(logits(policy, data, b), target[b])
            loss.backward()
            torch.nn.utils.clip_grad_norm_(policy.parameters(), 1., error_if_nonfinite=True)
            opt.step()
            total += loss.item() * len(b)
        log.append(total / len(ids))
    return policy.eval(), log


@torch.no_grad()
def predict(net, data, idx):
    return torch.cat([logits(net, data, b) for b in idx.split(256)])


def out_of_fold(variant, seed, epochs, groups, late, y):
    # Pick the second action with a model that saw no branch of that layout.
    # Evaluate its realized outcome to label each possible first action.
    choice = torch.arange(3).repeat(len(groups))
    visited = torch.zeros_like(choice)
    fold = groups.repeat_interleave(3)
    for k in range(SETTINGS["folds"]):
        fit = ((fold != k) & late[2]).nonzero().flatten()
        check = ((fold == k) & late[2]).nonzero().flatten()
        if not len(check):
            continue
        net, _ = train(variant, seed + 100 + k, epochs, late, y.reshape(-1, 3), fit)
        choice[check] = predict(net, late, check).argmax(-1)
        visited[check] += 1
    if not torch.equal(visited, late[2].long()):
        raise ValueError("An eligible second decision was missed or used twice")
    value = y.gather(-1, choice.view(-1, 3, 1)).squeeze(-1)
    return value, choice


def direct(variant, seed, epochs, early, late, y):
    # Exact policy gradient. Each batch contains every branch for each
    # sampled opening. A centered regression stabilizes the initial updates.
    torch.manual_seed(seed)
    one = Pilot(variant, SETTINGS["width"], prior=0.)
    torch.manual_seed(seed + 1)
    two = Pilot(variant, SETTINGS["width"], prior=0.)
    params = list(one.parameters()) + list(two.parameters())
    opt = torch.optim.AdamW(params, lr=SETTINGS["lr"], weight_decay=SETTINGS["decay"])
    log = []
    for epoch in range(epochs):
        total = 0.
        for param in opt.param_groups:
            param["lr"] = SETTINGS["lr"] * (1 - .8 * epoch / epochs)
        for b in torch.randperm(len(y)).split(SETTINGS["batch"]):
            j = (3 * b[:, None] + torch.arange(3)).flatten()
            opt.zero_grad(set_to_none=True)
            a = logits(one, early, b)
            z = logits(two, late, j).reshape(-1, 3, 3)
            z = z * late[2][j].reshape(-1, 3, 1)
            value = expectation(a, z, y[b])
            logp = a.log_softmax(-1)
            logq = z.log_softmax(-1)
            ent = -(logp.exp() * (logp + (logq.exp() * logq).sum(-1))).sum(-1)
            auxiliary = loss_control(a, y[b].mean(-1)) + loss_control(z, y[b])
            loss = -(value + SETTINGS["entropy"] * ent).mean() + .1 * auxiliary
            loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 1., error_if_nonfinite=True)
            opt.step()
            total += value.detach().sum().item()
        log.append(total / len(y))
    return one.eval(), two.eval(), log


def export(net, nodes, data):
    idx = data[2].nonzero().flatten()
    ids = idx[torch.linspace(0, len(idx)-1, min(8, len(idx))).long()]
    pred = predict(net, data, ids)
    return dict(net=net.export(8), probes=[dict(history=nodes[j][1], values=pred[i].tolist())
                                         for i, j in enumerate(ids.tolist())])


def fit(rows, variant, seed, epochs):
    x = [r[2][0] for r in rows]
    z = [node for r in rows for node in r[2][1:]]
    early, late = frames(x), frames(z)
    y = torch.from_numpy(np.stack([r[3] for r in rows]))
    groups = fold_ids([r[0] for r in rows])
    backward, picked = out_of_fold(variant, seed, epochs, groups, late, y)
    second, l2 = train(variant, seed + 1, epochs, late, y.reshape(-1, 3))
    first, l1 = train(variant, seed, epochs, early, backward)
    fixed, l0 = train(variant, seed, epochs, early, y.diagonal(dim1=1, dim2=2))
    left, right, ld = direct(variant, seed, epochs, early, late, y)
    models = dict(commit=export(fixed, x, early), early=export(first, x, early),
                  late=export(second, z, late), jointFirst=export(left, x, early),
                  jointLast=export(right, z, late))
    logs = dict(commit=l0, early=l1, late=l2, joint=ld)
    return dict(models=models, history=logs, folds=torch.bincount(groups).tolist(),
                actions=torch.bincount(picked[late[2]], minlength=3).tolist())


def main(args):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    stage, variant = args.stage, args.variant
    raw = (ROOT / f"fjord-{stage}-manifest.json").read_bytes()
    m = json.loads(raw)
    if stage != m["stage"]:
        raise ValueError("Unexpected manifest")
    rows = examples(m)
    for i in range(args.start, args.start + args.count):
        dest = ROOT / f"fjord-{stage}-{variant}-{i}.json"
        if dest.exists():
            raise FileExistsError(dest)
        before = time.monotonic()
        result = fit(rows, variant, SEED + 1000 * i, EPOCHS[stage])
        packet = dict(variant=variant, seed=SEED + 1000 * i, stage=stage,
                      settings=SETTINGS, manifest=sha256(raw).hexdigest(),
                      version=str(torch.__version__), **result)
        tmp = dest.with_suffix(".part")
        tmp.write_text(json.dumps(packet, allow_nan=False, separators=(",", ":")))
        tmp.replace(dest)
        print(dest.name, result["folds"], result["actions"], round(time.monotonic()-before, 2), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=EPOCHS)
    parser.add_argument("--variant", choices=["both", "mlp", "attention", "gru"], default="both")
    parser.add_argument("--start", type=int, choices=range(4), default=0)
    parser.add_argument("--count", type=int, choices=range(1, 5), default=2)
    main(parser.parse_args())
