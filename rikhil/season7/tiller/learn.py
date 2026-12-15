"""Matched full-trajectory PPO and grouped leave-one-out policy gradients."""
import argparse
import base64
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import time

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "memory"))
from model import Pilot, WIDTH
from train import sequences as gae

ROOT = Path("runs/s7")
ALGORITHMS = ("ppo", "rloo")
ARCHITECTURES = ("both", "mlp", "gru", "attention", "depth")


def leave_one_out(reward, group):
    """All siblings share a seat and start and use independent action draws."""
    if group <= 1 or len(reward) % group:
        raise ValueError("Broken group")
    returns = reward.sum(axis=1, dtype=np.float64).reshape(-1, group)
    advantage = (returns - returns.mean(axis=1, keepdims=True)) * group / (group-1)
    assert np.allclose(advantage.sum(axis=1), 0, atol=1e-7)
    return advantage.flatten()


def prepare(data, spec, algorithm):
    lengths = np.asarray(data["lengths"])
    group = spec["group"]
    if len(lengths) != spec["starts"]*2*group or data["frame"] != WIDTH+4:
        raise ValueError("Unexpected group or observation dimensions")
    valid = lengths > 0
    if not np.all(valid.reshape(-1, group) == valid[::group, None]):
        raise ValueError("Activation varied before first decision")
    if not valid.any():
        return None, None
    data["lengths"] = lengths[valid].tolist()
    if algorithm == "ppo":
        return gae(data, spec)
    if algorithm != "rloo":
        raise ValueError("Unknown estimator")
    frame = data["frame"]
    x = np.frombuffer(base64.b64decode(data.pop("binary"), validate=True), dtype="<f4")
    x = x.reshape(int(lengths.sum()), frame)
    if not np.isfinite(x).all():
        raise ValueError("Non-finite observation")
    mask = np.arange(lengths.max())[None, :] < lengths[valid, None]
    block = np.zeros((*mask.shape, frame), dtype=np.float32)
    block[mask] = x
    advantage = leave_one_out(block[:, :, -1], group)
    # One outcome per trajectory. No per-group scaling by empirical variance.
    # All sampled decisions in the same trajectory get the same advantage.
    block[:, :, -2] = advantage[:, None]
    block[:, :, -1] = 0
    return torch.from_numpy(block), torch.from_numpy(mask.astype(np.float32))


def update(model, optimizer, batch, mask, spec, algorithm, fraction):
    if batch is None:
        return {"error": 0., "skip": True}
    observations = batch[:, :, :WIDTH]
    actions, old, adv, target = batch[:, :, WIDTH:].unbind(-1)
    for group in optimizer.param_groups:
        group["lr"] = spec["rate"] * (.2 + .8*(1+math.cos(math.pi*fraction))/2)
    count = mask.sum()
    for epoch in range(spec["epochs"]):
        logits, value, _ = model(observations)
        logp = logits.log_softmax(dim=-1)
        diff = logp.gather(-1, actions.long().unsqueeze(-1)).squeeze(-1)-old
        ratio = diff.exp()
        kl = ((ratio-1-diff)*mask).sum()/count
        if epoch == 0:
            error = float((diff.detach().abs()*mask).max())
            if not error < .0008:
                raise ValueError(f"JS and PyTorch disagree by {error}")
        elif kl.item() > spec["max_kl"]:
            break
        terms = torch.minimum(ratio*adv, ratio.clamp(.8, 1.2)*adv)
        if algorithm == "rloo":
            # Each trajectory contributes the sum of its clipped policy
            # terms. A fixed divisor controls the effective step scale.
            policy = -(terms*mask).sum(1).mean()/8
            critic = policy.new_zeros(())
        else:
            policy = -(terms*mask).sum()/count
            critic = ((value-target).square()*mask).sum()/count
        entropy = -((logp.exp()*logp).sum(-1)*mask).sum()/count
        loss = policy+.38*critic-spec["entropy"]*(1-.8*fraction)*entropy
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), .65, error_if_nonfinite=True)
        optimizer.step()
    return dict(error=error, entropy=entropy.item(), kl=kl.item(), critic=critic.item(),
                applied=optimizer.param_groups[0]["lr"])


def compact(obj):
    return json.dumps(obj, separators=(",", ":"), allow_nan=False)


def run(args):
    if not re.fullmatch(r"tiller-[a-z0-9-]+", args.name):
        raise ValueError("Expected tiller- output name")
    spec = json.loads(args.config.read_bytes())
    identity = dict(config=hashlib.sha256(args.config.read_bytes()).hexdigest(),
                    algorithm=args.algorithm, variant=args.variant)
    out = ROOT/(args.name+".json")
    state = ROOT/(args.name+".pt")
    torch.manual_seed(spec["init"])
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    learner = Pilot(args.variant, spec["hidden"], spec["prior"])
    optimizer = torch.optim.Adam(learner.parameters(), lr=spec["rate"], eps=1e-5)
    history = []
    if args.resume:
        old = torch.load(state, map_location="cpu", weights_only=True)
        if old["identity"] != identity:
            raise ValueError("Checkpoint and recipe differ")
        history = old["history"]
        learner.load_state_dict(old["weights"])
        optimizer.load_state_dict(old["optimizer"])
        torch.random.set_rng_state(old["rng"])
    elif state.exists() or out.exists():
        raise ValueError("Choose a new name or resume a matching checkpoint")
    completed = spec["updates"]
    end = min(completed, args.stop_after or completed)
    if not len(history) < end or not 1 <= args.workers <= 16:
        raise ValueError("No updates scheduled or invalid worker limit")
    def export():
        return dict(stride=spec["stride"], network=learner.export(spec["stride"]))
    def save():
        usage = {k: sum(r["usage"][k] for r in history) for k in history[0]["usage"]}
        packet = dict(identity=identity, torch=str(torch.__version__), history=history, usage=usage,
                      done=len(history)==completed, policy=export())
        temp = state.with_suffix(".pt.tmp")
        torch.save(dict(identity=identity, weights=learner.state_dict(), optimizer=optimizer.state_dict(),
                        history=history, rng=torch.random.get_rng_state()), temp)
        os.replace(temp, state)
        temp = out.with_suffix(".json.tmp")
        temp.write_text(compact(packet))
        os.replace(temp, out)
    start = time.monotonic()
    cmd = ["node", "--v8-pool-size=1", "--single-threaded-gc", "season7/tiller/rollout.js", str(args.config), str(args.workers)]
    with subprocess.Popen(cmd, text=True, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as child:
        try:
            for i in range(len(history), end):
                if (ROOT/"STOP").exists():
                    break
                print(compact(dict(update=i, network=export()["network"])), file=child.stdin, flush=True)
                line = child.stdout.readline()
                if not line:
                    raise RuntimeError("Rollout process exited")
                packet = json.loads(line)
                if packet["update"] != i:
                    raise ValueError("Wrong update")
                batch, mask = prepare(packet, spec, args.algorithm)
                metrics = update(learner, optimizer, batch, mask, spec, args.algorithm, i/completed)
                history.append(dict(schedule=packet["schedule"], usage=packet["usage"], metrics=metrics))
                if (i+1)%8 == 0 or i == 0 or i+1 == end:
                    save()
                    count = lambda key: sum(r["usage"][key] for r in history)
                    print(i+1, "jobs", count("jobs"), "ticks", count("ticks"), "moves", count("samples"),
                          "active", count("active"), "informative", count("informative"),
                          "seconds", round(time.monotonic()-start, 2), flush=True)
        finally:
            child.stdin.close()
            child.wait()
    if child.returncode != 0:
        raise RuntimeError("Rollout process failed")
    if history:
        save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("name")
    parser.add_argument("config", type=Path)
    parser.add_argument("algorithm", choices=ALGORITHMS)
    parser.add_argument("--variant", choices=ARCHITECTURES, default="both")
    parser.add_argument("--workers", type=int, default=1)
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--stop-after", type=int)
    run(parser.parse_args())
