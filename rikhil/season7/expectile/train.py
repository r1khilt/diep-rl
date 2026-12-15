"""Implicit Q-learning for the exact offline decision streams used by Gust."""
import argparse
import copy
from hashlib import sha256
import json
from math import cos, pi, ceil
from pathlib import Path
import subprocess
import sys
import time

import torch
import torch.nn.functional as F

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"gust"))
from fit import (ROOT, Pilot, arrays, read_groups, batch, dueling, choices, parity,
                 EPOCHS, SEED)

FAMILIES = dict(knot="knot", knotlarge="knot", trim="trim", trimlarge="trim", train="gust")
PARAMS = dict(tau=.75, beta=8., cap=100., width=32, batch=24, rate=.002, decay=.001)


def expectile(error, tau):
    """Positive residuals above the state value receive the larger weight."""
    if not .5 <= tau < 1:
        raise ValueError("Expected an upper expectile")
    return torch.where(error > 0, tau, 1-tau)*error.square()


@torch.no_grad()
def bootstrap(phi, final, active, value):
    """The final transition ends with zero potential. Never read padded V."""
    done = (final[:, None]-phi).expand_as(value).clone()
    if value.size(-1) > 1:
        future = (value[:, 1:]+phi[:, 1:]).clamp(-1, 1)-phi[:, :-1]
        done[:, :-1] = torch.where(active[:, 1:], future, done[:, :-1])
    return done.masked_fill(~active, 0.)


def weights(advantage, beta, cap):
    if beta < 0 or not 1 <= cap <= 1.e4:
        raise ValueError("Invalid actor weighting")
    return (advantage*beta).clamp(max=20).exp().clamp(max=cap)


def policy_loss(logits, action, mask, weight):
    ce = F.cross_entropy(logits[mask], action[mask], reduction="none")
    w = weight[mask]
    return (w*ce).sum()/w.sum().clamp_min(1.e-8)


def policy(net, x, action):
    return choices(dueling(*net(x)[:2]), action)


def step(optimizer, net, loss):
    optimizer.zero_grad(set_to_none=True)
    loss.backward()
    torch.nn.utils.clip_grad_norm_(net.parameters(), 1., error_if_nonfinite=True)
    optimizer.step()


def learn(data, seed, epochs, variant="both", params=PARAMS):
    """Two critics, one state value and two separate policy extractions.

    Both actors start with the same weights, consume identical minibatches
    and get no future or hidden inputs. The clone is the zero-beta control.
    """
    torch.manual_seed(seed)
    make = lambda: Pilot(variant, params["width"], prior=0)
    value = make()
    q = [make(), make()]
    lag = [copy.deepcopy(m).eval().requires_grad_(False) for m in q]
    torch.manual_seed(seed)
    actor = make()
    clone = copy.deepcopy(actor)
    opt = lambda m: torch.optim.AdamW(m.parameters(), lr=params["rate"], weight_decay=params["decay"])
    vo, qo, ao, co = opt(value), [opt(m) for m in q], opt(actor), opt(clone)
    n, size = len(data[0]), params["batch"]
    # Retain one quarter of pre-epoch target weights after each epoch.
    # Limit the step on tiny diagnostic collections.
    alpha = min(.15, 1-.25**(1/ceil(n/size)))
    history = []
    order = torch.Generator().manual_seed(seed ^ 0x234DFE)
    for e in range(epochs):
        metrics = torch.zeros(3)
        for idx in torch.randperm(n, generator=order).split(size):
            x, a, phi, final, mask = batch(data, idx)
            with torch.no_grad():
                floor = torch.minimum(*[policy(m, x, a) for m in lag])
            v = value(x)[1]
            vl = expectile((floor-v)[mask], params["tau"]).mean()
            step(vo, value, vl)
            with torch.no_grad():
                goal = bootstrap(phi, final, mask, value(x)[1])
            part = [vl.item()]
            for current, target, optimizer in zip(q, lag, qo):
                pred = policy(current, x, a)
                loss = F.mse_loss(pred[mask], goal[mask])
                step(optimizer, current, loss)
                with torch.no_grad():
                    for p, b in zip(current.parameters(), target.parameters()):
                        b.lerp_(p, alpha)
                part.append(loss.item())
            metrics += len(idx)*torch.tensor(part)/n
        history.append(dict(zip(("value", "first", "second"), metrics.tolist())))
        print("value", seed, e+1, metrics.tolist(), flush=True)

    # Freeze the fitted advantages and keep the 2nd pass independent
    # from critic feedback. Only the chosen actions appear in either loss.
    advantage = torch.zeros_like(data[2])
    with torch.no_grad():
        for idx in torch.arange(n).split(size):
            x, a, _, _, mask = batch(data, idx)
            floor = torch.minimum(*[policy(m, x, a) for m in lag])
            delta = (floor-value(x)[1]).masked_fill(~mask, 0.)
            advantage[idx, :, :x.shape[1]] = delta.reshape(len(idx), -1, x.shape[1])
    aw = weights(advantage, params["beta"], params["cap"])
    used = aw[data[-1]]
    study = dict(average=used.mean().item(), largest=used.max().item(),
                 effective=(used.sum().square()/used.square().sum()).item(),
                 clipped=(used >= params["cap"]).sum().item(), alpha=alpha)
    order = torch.Generator().manual_seed(seed ^ 0x234DFE)
    for e in range(epochs):
        for optimizer in (ao, co):
            optimizer.param_groups[0]["lr"] = params["rate"]*(.55+.45*cos(pi*e/max(1, epochs-1)))
        metrics = torch.zeros(2)
        for idx in torch.randperm(n, generator=order).split(size):
            x, a, _, _, mask = batch(data, idx)
            w = aw[idx, :, :x.shape[1]].flatten(0, 1)
            values = []
            for m, optimizer, weight in [(actor, ao, w), (clone, co, torch.ones_like(w))]:
                loss = policy_loss(m(x)[0], a, mask, weight)
                step(optimizer, m, loss)
                values.append(loss.item())
            metrics += len(idx)*torch.tensor(values)/n
        history[e].update(dict(zip(("actor", "clone"), metrics.tolist())))
        print("extract", seed, e+1, metrics.tolist(), flush=True)
    return {"actor":actor.eval(), "clone":clone.eval()}, history, study


def run(stage, count, variant):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    subprocess.run(["node","--single-threaded-gc","--v8-pool-size=1",
                    f"season7/{FAMILIES[stage]}/data.js","verify",stage],check=True)
    raw = (ROOT/f"gust-{stage}-manifest.json").read_bytes()
    m = json.loads(raw)
    groups = read_groups(m)
    data = arrays(groups)
    if int(data[-1].sum()) != m["counts"]["decisions"]:
        raise ValueError("Incorrect training denominator")
    for i in range(count):
        dest = ROOT/f"expectile-{stage}-{variant}-{i}.json"
        if dest.exists():
            raise ValueError("Existing fit")
        seed = SEED+i
        start = time.monotonic()
        pair, progress, stats = learn(data, seed, EPOCHS[stage], variant)
        fits = {k:dict(net=model.export(m["stride"]),probe=parity(model,groups,data))
                for k, model in pair.items()}
        packet = dict(stage=stage, seed=seed, variant=variant, params=PARAMS, stats=stats,
                      manifest=sha256(raw).hexdigest(), history=progress, fits=fits,
                      version=str(torch.__version__))
        with dest.open("x") as f:
            json.dump(packet, f, separators=(",",":"), allow_nan=False)
        print(dest,round(time.monotonic()-start,2),"seconds",stats,flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage",choices=FAMILIES)
    parser.add_argument("--count",type=int,choices=range(1,5),default=2)
    parser.add_argument("--variant",choices=("both","attention","mlp","gru"),default="both")
    a = parser.parse_args()
    run(a.stage,a.count,a.variant)
