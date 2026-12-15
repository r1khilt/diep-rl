"""Preference learning on four complete continuations of each Trim opening.

A frozen imitation model scores the probability of each sequence. Optimize
the log odds of the higher-scoring continuation under the new policy relative
to imitation. Compare a sum of log ratios to a length-normalized objective.
"""
from hashlib import sha256
from pathlib import Path
import copy
import json
import sys
import time

import torch
from torch.nn import functional as F

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "gust"))
from fit import Pilot, read_groups, arrays, batch, choices, parity, ROOT

SETTINGS = dict(epochs=8, batch=48, rate=.0012, beta=.6, anchor=.025, smoothing=.04)
STAGE = "trimlarge"
MODES = ["sum", "mean"]
SEED = 1789300000


def preference(log_ratio, outcome, mask, mode):
    """Equal weight per matched opening, then per distinct-result pair."""
    batch_size = len(outcome) // 4
    assert mode in MODES and mask.any(-1).all()
    ratio = (log_ratio * mask).sum(-1)
    if mode == "mean":
        # Match the temperature at length four, close to the corpus average.
        ratio = 4 * ratio / mask.sum(-1)
    ratio = ratio.view(batch_size, 4)
    result = outcome.view(batch_size, 4)
    i, j = torch.triu_indices(4, 4, offset=1)
    sign = torch.sign(result[:, i] - result[:, j])
    active = (sign != 0).float()
    n = active.sum(-1)
    assert (n > 0).all()
    score = SETTINGS["beta"] * (ratio[:, i] - ratio[:, j]) * sign
    smooth = SETTINGS["smoothing"]
    terms = (1-smooth)*F.softplus(-score) + smooth*F.softplus(score)
    return ((terms * active).sum(-1)/n).mean(), int(n.sum())


def learn(data, spec, mode, seed):
    torch.manual_seed(seed)
    ref = Pilot("both", hidden=32)
    ref.restore(spec)
    actor = copy.deepcopy(ref)
    ref.requires_grad_(False).eval()
    opt = torch.optim.AdamW(actor.parameters(), lr=SETTINGS["rate"], weight_decay=.001)
    scores = data[3]
    valid = torch.nonzero(scores.amax(-1) != scores.amin(-1)).view(-1)
    assert len(valid) == 9104
    # Cache the frozen probabilities on the observed prefixes. Padding is
    # never scored and no future frame is an input to the recurrent encoder.
    T = data[-1].size(-1)
    old = torch.zeros((len(scores), 4, T, 11))
    with torch.no_grad():
        for ids in valid.split(96):
            x, *_ = batch(data, ids)
            steps = x.size(1)
            old[ids, :, :steps] = ref(x)[0].log_softmax(-1).reshape(len(ids), 4, steps, 11)
    history = []
    order = torch.Generator().manual_seed(seed)
    for e in range(SETTINGS["epochs"]):
        total = torch.zeros(2)
        pairs = 0
        for ids in valid[torch.randperm(len(valid), generator=order)].split(SETTINGS["batch"]):
            x, a, _, outcome, mask = batch(data, ids)
            prior = old[ids, :, :x.size(1)].flatten(0, 1)
            logp = actor(x)[0].log_softmax(-1)
            delta = logp - prior
            rank, n = preference(choices(delta, a), outcome, mask, mode)
            kl = -(prior.exp()*delta).sum(-1)[mask].mean()
            loss = rank + SETTINGS["anchor"] * kl
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(actor.parameters(), 1., error_if_nonfinite=True)
            opt.step()
            pairs += n
            total += len(ids)*torch.stack((rank.detach(), kl.detach()))
        rank, kl = (total / len(valid)).tolist()
        history.append(dict(rank=rank, kl=kl, pairs=pairs))
        print(mode, seed, e+1, pairs, round(rank, 6), round(kl, 6), flush=True)
    return actor.eval(), history


def run():
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    raw = (ROOT / "gust-trimlarge-manifest.json").read_bytes()
    m = json.loads(raw)
    assert (m["stage"], m["group"], m["stride"]) == (STAGE, 4, 96)
    source = Path("season7/expectile/trimlarge-both.json").read_bytes()
    clone = json.loads(source)["pairs"]
    assert len(clone) == 2 and all(q["manifest"] == sha256(raw).hexdigest() for q in clone)
    groups = read_groups(m)
    data = arrays(groups)
    assert int(data[-1].sum()) == m["counts"]["decisions"] == 447134
    for mode in MODES:
        for i, q in enumerate(clone):
            seed = SEED+i
            start = time.monotonic()
            dest = ROOT / f"kelp-{mode}-{i}.json"
            if dest.exists():
                existing = json.loads(dest.read_text())
                assert (existing["source"], existing["settings"], existing["mode"], existing["seed"]) == (
                    sha256(source).hexdigest(), SETTINGS, mode, seed)
                continue
            net, history = learn(data, q["fits"]["clone"]["net"], mode, seed)
            fit = dict(net=net.export(96), probe=parity(net, groups, data))
            packet = dict(source=sha256(source).hexdigest(), manifest=q["manifest"],
                          settings=SETTINGS, mode=mode, seed=seed, history=history, fit=fit)
            tmp = dest.with_suffix(".tmp")
            tmp.write_text(json.dumps(packet, allow_nan=False, separators=(",", ":")))
            tmp.replace(dest)
            print(dest, round(time.monotonic()-start, 2), flush=True)


if __name__ == "__main__":
    run()
