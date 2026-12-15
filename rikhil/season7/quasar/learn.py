"""Matched tactical returns with three optimizers and a depth-attention ablation."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import subprocess
import sys

import torch
from torch.nn import functional as F

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "gust"))
import fit

EPOCHS = {"quasarsmall": 16, "quasar": 10, "quasarplus": 8, "quasarfast": 8}
MODELS = {"Flat": ("mlp", "retrace"), "Double": ("both", "retrace"),
          "Deep": ("depth", "retrace"), "Monte": ("both", "mc"),
          "Actor": ("both", "awr"), "Advantage": ("mlp", "awr")}
SEED = 1792760000
ACTOR = dict(temperature=.55, cap=8., critic=.5, penalty=.025, first=1.5)


def policy_loss(net, batch, group):
    """Fit a density ratio relative to the known exploratory sampler.

    The pure baseline trajectory is for the matched opening advantage and
    reported comparisons. It is excluded from action likelihood because
    its later states have no support for alternative actions.
    """
    x, a, _, final, mask = batch
    logits, value, _ = net(x)
    valid = mask.clone()
    valid[::group] = False
    prior = torch.full_like(logits, .75 / 10)
    prior[..., 0] = .25
    # Codes are drawn without replacement at the first intervention.
    # Marginally, every exploratory replica is uniform at that step.
    prior[:, 0] = 1 / 11
    rewards = final[:, None].expand_as(value)
    with torch.no_grad():
        advantage = rewards - value.clamp(-1, 1)
        # All siblings have the same delivered prefix at decision zero.
        shared = final.view(-1, group).mean(-1, keepdim=True)
        advantage[:, 0] = final - shared.repeat_interleave(group)
        importance = (advantage / ACTOR["temperature"]).exp().clamp(max=ACTOR["cap"])
        importance[:, 0] *= ACTOR["first"]
        importance = importance[valid]
        importance /= importance.mean()
    q = logits[valid]
    # Training fits logits adding to log behavior probabilities. At play
    # time compare only the logits, with an explicit pilot fallback.
    ce = F.cross_entropy(q + prior[valid].log(), a[valid], reduction="none")
    policy = (importance * ce).mean()
    critic = F.smooth_l1_loss(value[valid], rewards[valid], beta=.6)
    penalty = q.square().mean()
    loss = policy + ACTOR["critic"]*critic + ACTOR["penalty"]*penalty
    summary = torch.stack([loss, policy, critic, penalty, (q.argmax(-1) == 0).float().mean()])
    return loss, summary.detach()


def actor(data, group, variant, seed, epochs):
    torch.manual_seed(seed)
    hp = fit.RECIPE
    net = fit.Pilot(variant, hp["width"], prior=0)
    optimizer = torch.optim.AdamW(net.parameters(), lr=hp["rate"], weight_decay=.001)
    order = torch.Generator().manual_seed(seed ^ 0x234DFE)
    history = []
    n = len(data[0])
    for epoch in range(epochs):
        for g in optimizer.param_groups:
            g["lr"] = hp["rate"] * (1-.8 * epoch / max(1, epochs-1))
        metrics = torch.zeros(5)
        for ids in torch.randperm(n, generator=order).split(hp["batch"]):
            optimizer.zero_grad(set_to_none=True)
            loss, summary = policy_loss(net, fit.batch(data, ids), group)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
            optimizer.step()
            metrics += summary * len(ids) / n
        history.append(dict(zip(["loss", "policy", "value", "penalty", "defer"], metrics.tolist())))
    return net.eval(), history


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", choices=EPOCHS)
    parser.add_argument("--models", nargs="+", choices=MODELS, default=list(MODELS))
    args = parser.parse_args()
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    stage = args.stage
    subprocess.run(["node", "--single-threaded", "--single-threaded-gc",
                    "season7/quasar/data.js", "verify", stage], check=True)
    raw = (fit.ROOT/f"gust-{stage}-manifest.json").read_bytes()
    manifest = json.loads(raw)
    groups = fit.read_groups(manifest)
    data = fit.arrays(groups)
    assert int(data[-1].sum()) == manifest["counts"]["decisions"]
    print("matched groups", len(groups), "decisions", int(data[-1].sum()), flush=True)
    nr = 2 if stage == "quasarsmall" else 3
    for label in args.models:
        variant, method = MODELS[label]
        for i in range(nr):
            seed, epochs = SEED + i, EPOCHS[stage]
            dest = fit.ROOT / f"{stage}-{label.lower()}-{i}.json"
            settings = dict(stage=stage, seed=seed, variant=variant, method=method,
                            manifest=sha256(raw).hexdigest(), version=str(torch.__version__),
                            epochs=epochs, recipe=fit.RECIPE, actor=ACTOR)
            if dest.exists():
                saved = json.loads(dest.read_text())
                if any(saved.get(k) != v for k, v in settings.items()):
                    raise ValueError("Changed training configuration")
                continue
            if method == "awr":
                net, hist = actor(data, manifest["group"], variant, seed, epochs)
            else:
                net, hist = fit.train(data, manifest["group"], method, seed, epochs, variant)
            assert all(math.isfinite(s) for row in hist for s in row.values())
            packet = dict(**settings, history=hist, net=net.export(manifest["stride"]),
                          probe=fit.parity(net, groups, data))
            tmp = dest.with_suffix(".tmp")
            tmp.write_text(json.dumps(packet, allow_nan=False, separators=(",", ":")))
            tmp.replace(dest)
            print(label, i, hist[-1], flush=True)


if __name__ == "__main__":
    main()
