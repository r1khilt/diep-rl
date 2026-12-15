"""Fit a single opening decision from complete, paired teacher outcomes."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

import torch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "memory"))
from model import Pilot, FEATURES

NAMES = ["Summit", "Duelist", "Shadow", "Helm", "Surge"]
STEPS, STRIDE = 9, 8


def dataset(path):
    x, scores, available = [], [], []
    with path.open() as f:
        h = json.loads(next(f))
        assert not h["evaluation"] and h["names"] == NAMES
        assert 930000000 <= h["seed"] < h["seed"] + h["starts"] <= 940000000
        for j in range(2*h["starts"]):
            row = json.loads(next(f))
            assert row["seed"] == h["seed"] + j//2 and row["seat"] == j%2
            if j%2:
                assert (row["condition"], row["enemy"]) == pair
            pair = (row["condition"], row["enemy"])
            games = row["records"]
            assert list(games) == NAMES
            results = [game["result"] for game in games.values()]
            assert all(r in (-1, 0, 1) for r in results)
            assert all(0 < game["ticks"] <= h["limit"] and
                       (not game["timeout"] or game["ticks"] == h["limit"])
                       for game in games.values())
            scores.append([(r+1)/2 for r in results])
            if row["x"] is None:
                assert len(set(results)) == 1 and games["Summit"]["ticks"] <= 64
                continue
            assert len(row["x"]) == STEPS*FEATURES
            x.append(row["x"])
            available.append(j)
        usage = json.loads(next(f))["usage"]
        assert usage["jobs"] == len(scores)*len(NAMES) and not f.read().strip()
    X = torch.tensor(x, dtype=torch.float32).reshape(-1, STEPS, FEATURES)
    assert len(X) and torch.isfinite(X).all() and X.abs().max() <= 2
    y = torch.tensor(scores)
    fixed = NAMES[y.mean(0).argmax().item()]
    metrics = {name: dict(w=int((col == 1).sum()), l=int((col == 0).sum()),
                          d=int((col == 0.5).sum()), points=col.mean().item())
               for name, col in zip(NAMES, y.T)}
    h.update(usage=usage, fixed=fixed, teachers=metrics, examples=len(x),
             informative=int((y.amax(1) > y.amin(1)).sum()),
             hindsight=y.amax(1).mean().item())
    return X, y[available], h


def targets(y, helm):
    # Linear soft labels. E[target_i - target_j] is proportional to the
    # expected paired point gap, including a predeclared preference for Helm.
    u = y.clone()
    u[:, NAMES.index("Helm")] += helm
    t = (1 + 0.8*(u-u.mean(1, keepdim=True))) / len(NAMES)
    assert t.min() > 0 and torch.allclose(t.sum(1), torch.ones(len(t)))
    return t


@torch.no_grad()
def parity(model, network, x):
    batch = x[:16]
    expected = model(batch)[0]
    result = subprocess.run(["node", str(HERE/"parity.js")], input=json.dumps(
        dict(network=network, batch=batch.tolist())), text=True, capture_output=True, check=True)
    actual = torch.tensor(json.loads(result.stdout))
    torch.testing.assert_close(actual, expected, rtol=1e-5, atol=2e-6)
    return (actual-expected).abs().max().item()


def fit(x, y, variant, prior, args, seed):
    torch.manual_seed(seed)
    model = Pilot(variant, args.hidden, prior=0.)
    # Only five policy outputs are used. Retain zero padding for the shared
    # export format. This supervised exercise has no critic or RL rewards.
    with torch.no_grad():
        model.policy.weight[len(NAMES):].zero_()
        for p in model.critic.parameters():
            p.zero_()
            p.requires_grad_(False)
    t = targets(y, prior)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.02)
    ordering = torch.Generator().manual_seed(seed)
    for epoch in range(args.epochs):
        for idx in torch.randperm(len(x), generator=ordering).split(args.batch):
            logits = model(x[idx])[0][:, -1, :len(NAMES)]
            loss = torch.nn.functional.cross_entropy(logits, t[idx])
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1, error_if_nonfinite=True)
            optimizer.step()
    network = model.export(STRIDE)
    model.eval()
    with torch.no_grad():
        pred = model(x)[0][:, -1, :len(NAMES)]
        info = dict(variant=variant, helm=prior,
                    kl=torch.nn.functional.kl_div(pred.log_softmax(1), t, reduction="batchmean").item(),
                    counts=pred.argmax(1).bincount(minlength=len(NAMES)).tolist(),
                    parity=parity(model, network, x))
    return network, info


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("samples", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--epochs", type=int, default=24)
    parser.add_argument("--hidden", type=int, default=16)
    parser.add_argument("--batch", type=int, default=128)
    parser.add_argument("--lr", type=float, default=0.006)
    args = parser.parse_args()
    assert args.epochs > 0 and args.lr > 0 and args.batch > 0
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    x, y, h = dataset(args.samples)
    h["fit"] = dict(epochs=args.epochs, hidden=args.hidden, batch=args.batch,
                    lr=args.lr, torch=torch.__version__)
    h["diagnostics"] = {}
    models = {}
    for name, variant, prior in [("Chorus", "gru", 0.04), ("Unbiased", "gru", 0.),
                                 ("LastFrame", "mlp", 0.04)]:
        models[name], h["diagnostics"][name] = fit(x, y, variant, prior, args, h["seed"])
    print(json.dumps(h, indent=2))
    with args.output.open("x") as f:
        json.dump(dict(**h, models=models), f, separators=(",", ":"), allow_nan=False)


if __name__ == "__main__":
    main()
