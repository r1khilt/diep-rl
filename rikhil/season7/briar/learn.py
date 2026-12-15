"""Learn ranked or absolute values of camera-only responses to traps."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

import torch
import torch.nn.functional as F

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "gust"))
import fit

EPOCHS = dict(briarsmoke=2, briarpilot=18, briar=10, briarwide=8, briarfull=8)
METHODS = dict(Flat=("mlp", "mc"), Monte=("both", "mc"),
               Retrace=("both", "retrace"), Rank=("both", "rank"),
               PlainRank=("mlp", "rank"), MemoryRank=("gru", "rank"))
SEED = 2007790000
RANK = dict(temp=.6, scale=.8, weight=.55, l2=.008)


def opening(logits, actions, rewards, group):
    """Compare different first actions on exactly the same camera prefix.

    The first replica is the fixed pilot for the whole game, so it has a
    different continuation distribution. Only compare exploratory replicas
    to one another here. Their first actions are drawn without replacement
    and all share the same randomized continuation law. The absolute return
    loss uses the fixed pilot too. Ties have preference probability one half.
    """
    a = actions[:, 0].view(-1, group)[:, 1:]
    values = logits[::group, 0].gather(1, a)
    r = rewards.view(-1, group)[:, 1:]
    i, j = torch.triu_indices(group-1, group-1, 1)
    diff = r[:, i] - r[:, j]
    margin = values[:, i] - values[:, j]
    target = (diff / RANK["temp"]).sigmoid()
    loss = F.binary_cross_entropy_with_logits(margin / RANK["scale"], target, reduction="none")
    return loss.mean()


def rank_loss(net, batch, group):
    x, a, potential, final, mask = batch
    logits, value, _ = net(x)
    pred = fit.choices(fit.dueling(logits, value), a)
    target = fit.returns(potential, final, mask, a)
    estimate = F.smooth_l1_loss(pred[mask], target[mask], beta=.6)
    order = opening(logits, a, final, group)
    penalty = logits[mask].square().mean()
    total = estimate + RANK["weight"] * order + RANK["l2"] * penalty
    return total, torch.stack([total, estimate, order, penalty]).detach()


def ranked(data, group, variant, seed, epochs):
    torch.manual_seed(seed)
    hp = fit.RECIPE
    net = fit.Pilot(variant, hp["width"], prior=0)
    optimizer = torch.optim.AdamW(net.parameters(), lr=hp["rate"], weight_decay=.001)
    order = torch.Generator().manual_seed(seed ^ 0x234DFE)
    history = []
    n = len(data[0])
    for e in range(epochs):
        for g in optimizer.param_groups:
            g["lr"] = hp["rate"]*(1-.8*e/max(1, epochs-1))
        metrics = torch.zeros(4)
        for ids in torch.randperm(n, generator=order).split(hp["batch"]):
            optimizer.zero_grad(set_to_none=True)
            loss, row = rank_loss(net, fit.batch(data, ids), group)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            optimizer.step()
            metrics += row*len(ids)/n
        history.append(dict(zip(["loss", "value", "preference", "penalty"], metrics.tolist())))
    return net.eval(), history


def self_check():
    # An exploratory win over a loss must pull up the winner, and a change
    # to the frozen pilot's score must not affect the pairwise ordering.
    logit = torch.zeros(4, 1, 11, requires_grad=True)
    a = torch.tensor([[0], [8], [3], [1]])
    reward = torch.tensor([1., 1., -1., 0.])
    loss = opening(logit, a, reward, 4)
    loss.backward()
    assert logit.grad[0, 0, 8] < 0 < logit.grad[0, 0, 3]
    assert logit.grad[0, 0, 0] == 0
    reward[0] = -1
    assert torch.equal(loss, opening(logit, a, reward, 4))
    perm = torch.tensor([0, 2, 3, 1])
    assert torch.allclose(loss, opening(logit, a[perm], reward[perm], 4))
    assert torch.isfinite(loss)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", choices=EPOCHS)
    parser.add_argument("--models", choices=METHODS, nargs="+", default=list(METHODS))
    args = parser.parse_args()
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    self_check()
    stage = args.stage
    subprocess.run(["node", "--single-threaded", "--single-threaded-gc",
                    "season7/briar/data.js", "verify", stage], check=True)
    raw = (fit.ROOT / f"gust-{stage}-manifest.json").read_bytes()
    manifest = json.loads(raw)
    groups = fit.read_groups(manifest)
    data = fit.arrays(groups)
    assert int(data[-1].sum()) == manifest["counts"]["decisions"]
    group = manifest["group"]
    assert all(len({q[1][0][1] for q in g[1:]}) == group-1 for _, _, g in groups)
    for label in args.models:
        variant, method = METHODS[label]
        for i in range(2 if stage in ("briarsmoke", "briarpilot") else 3):
            seed, epochs = SEED+i, EPOCHS[stage]
            dest = fit.ROOT / f"{stage}-{label.lower()}-{i}.json"
            settings = dict(stage=stage, seed=seed, variant=variant, method=method,
                            manifest=sha256(raw).hexdigest(), epochs=epochs, recipe=fit.RECIPE,
                            rank=RANK, version=str(torch.__version__))
            if dest.exists():
                prev = json.loads(dest.read_text())
                if any(prev.get(k) != v for k, v in settings.items()):
                    raise ValueError("Refusing to mix incompatible Briar runs")
                continue
            if method == "rank":
                net, history = ranked(data, group, variant, seed, epochs)
            else:
                net, history = fit.train(data, group, method, seed, epochs, variant)
            packet = dict(**settings, history=history, net=net.export(manifest["stride"]),
                          probe=fit.parity(net, groups, data))
            temp = dest.with_suffix(".tmp")
            temp.write_text(json.dumps(packet, allow_nan=False, separators=(",", ":")))
            temp.replace(dest)
            print(label, i, history[-1], flush=True)


if __name__ == "__main__":
    main()
