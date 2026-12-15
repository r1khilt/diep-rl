"""Full-information policy improvement from matched simulator rollouts.

Learn only from the five returns at the chosen decision. A policy prediction
cannot see the reference action, branch length, identity, seed or result.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import math

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

FOLDER = Path("season7/lyra")
BODY, TOKENS, WIDTH, STEPS, ACTIONS = 82, 8, 162, 5, 5
HIDDEN, KEY = 32, 12
TYPES = ("flat", "memory", "attention", "both", "actor", "distribution")
HP = dict(width=WIDTH, body=BODY, hidden=HIDDEN, key=KEY, steps=STEPS,
          actions=ACTIONS, epochs=14, batch=80, lr=.0025, seed=1792390000)


def load(name):
    raw = (FOLDER/f"{name}-rollouts.json").read_bytes().strip()
    data = json.loads(raw)
    meta = data["info"]
    assert [meta[k] for k in ("columns", "body", "capacity", "token", "size")] == [WIDTH, BODY, TOKENS, 10, STEPS]
    assert meta["options"] == ["Keep", "Short", "Net", "Blend", "Tree"]
    assert data["key"] == name and data["usage"]["choices"] > 0
    assert len(data["parts"]) == 4
    for i, part in enumerate(data["parts"]):
        rows = [r for j, r in enumerate(data["rows"]) if (j//2) % 4 == i]
        assert hashlib.sha256(json.dumps(rows, separators=(",", ":")).encode()).hexdigest() == part["digest"]
    n = data["usage"]["choices"]
    obs = np.zeros((n, STEPS, WIDTH), np.float32)
    labels = np.empty((n, ACTIONS), np.float32)
    counts = np.empty(n, np.int64)
    i = 0
    for r in data["rows"]:
        if r["step"] < 0:
            continue
        x = np.frombuffer(base64.b64decode(r["encoded"], validate=True), np.int8).reshape(-1, WIDTH)
        assert 1 <= len(x) <= STEPS and np.all((x >= -120) & (x <= 120))
        counts[i] = len(x)
        obs[i, :len(x)] = x/60.
        labels[i] = [(outcome[0]+1)/2 for outcome in r["results"]]
        i += 1
    assert i == n and np.isin(labels, [0., .5, 1.]).all()
    assert np.isin(obs[..., BODY::10], [0., 1.]).all()
    meta = dict(name=name, sha=hashlib.sha256(raw).hexdigest(), n=n)
    return (torch.from_numpy(obs), torch.from_numpy(counts), torch.from_numpy(labels)), meta


class Policy(nn.Module):
    def __init__(self, kind):
        super().__init__()
        assert kind in TYPES
        self.kind = kind
        self.body = nn.Linear(BODY, HIDDEN)
        self.point = nn.Linear(10, KEY)
        self.query = nn.Linear(HIDDEN, KEY)
        self.inject = nn.Linear(KEY, HIDDEN, bias=False)
        self.cell = nn.GRU(HIDDEN, HIDDEN, batch_first=True)
        self.read = nn.Linear(HIDDEN, HIDDEN)
        self.head = nn.Linear(HIDDEN, ACTIONS*3)

    def forward(self, obs, counts):
        h = self.body(obs[..., :BODY]).tanh()
        if self.kind not in ("flat", "memory"):
            obj = obs[..., BODY:].unflatten(-1, (TOKENS, 10))
            mask = obj[..., 0]
            keys = self.point(obj).tanh()
            logits = (self.query(h).unsqueeze(-2)*keys).sum(-1)/math.sqrt(KEY)
            weight = logits.masked_fill(mask == 0, -1e4).softmax(-1)*mask
            h = h + self.inject((weight.unsqueeze(-1)*keys).sum(-2))
        if self.kind not in ("flat", "attention"):
            h = h + self.cell(h)[0]
        h = h[torch.arange(len(h)), counts-1]
        return self.head(self.read(h).tanh()).reshape(-1, ACTIONS, 3)


def values(kind, z):
    if kind == "distribution":
        prob = z.softmax(-1)
        return prob[..., 2]+.5*prob[..., 1]
    return z[..., 0]-z[..., 0].mean(-1, keepdim=True)


def loss(kind, z, rewards):
    # Centering within the matched set subtracts the difficulty of this
    # particular start. The four regression variants share all targets.
    advantage = rewards-rewards.mean(-1, keepdim=True)
    if kind == "distribution":
        return F.cross_entropy(z.flatten(0, 1), (rewards*2).long().flatten())
    estimate = values(kind, z)
    if kind == "actor":
        # Conditional on the sampled state all five outcomes are available.
        # Sum the policy gradient over actions directly, no importance ratio.
        p = (estimate/.20).softmax(-1)
        kl = (p*((estimate/.20).log_softmax(-1)+math.log(ACTIONS))).sum(-1)
        return (-(p*advantage).sum(-1)+.035*kl).mean()+.10*estimate.square().mean()
    return (estimate-advantage).square().mean()


def train(kind, seed, data):
    obs, counts, rewards = data
    torch.manual_seed(seed)
    net = Policy(kind)
    optimizer = torch.optim.AdamW(net.parameters(), lr=HP["lr"], weight_decay=.02)
    generator = torch.Generator().manual_seed(seed+91)
    curve = []
    for epoch in range(HP["epochs"]):
        order = torch.randperm(len(obs), generator=generator)
        total = 0.
        for ids in order.split(HP["batch"]):
            logits = net(obs[ids], counts[ids])
            obj = loss(kind, logits, rewards[ids])
            optimizer.zero_grad(set_to_none=True)
            obj.backward()
            nn.utils.clip_grad_norm_(net.parameters(), .5)
            optimizer.step()
            total += float(obj.detach())*len(ids)
        curve.append(total/len(obs))
    with torch.no_grad():
        # Probe multiple history lengths including truncated windows.
        ids = torch.arange(10)
        lengths = torch.minimum(counts[ids], 1+ids % STEPS)
        output = values(kind, net(obs[ids], lengths))
        check = [dict(n=int(n), v=v.tolist()) for n, v in zip(lengths, output)]
    return dict(seed=seed, curve=curve, probes=check,
                state={k: w.flatten().tolist() for k, w in net.state_dict().items()})


def main():
    p = argparse.ArgumentParser()
    p.add_argument("size", choices=["warm", "wide"])
    p.add_argument("--smoke", action="store_true")
    args = p.parse_args()
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    raw = [load(k) for k in (["warm"] if args.size == "warm" else ["warm", "wide"])]
    data = [torch.cat(xs) for xs in zip(*(d for d, _ in raw))]
    if args.smoke:
        data = [v[:64] for v in data]
    fitted = {}
    for kind in TYPES:
        fitted[kind] = [train(kind, HP["seed"]+i, data) for i in range(1 if args.smoke else 3)]
        print(args.size, kind, len(data[0]), [round(v["curve"][-1], 6) for v in fitted[kind]], flush=True)
    if not args.smoke:
        dest = Path("runs/s7")/f"lyra-{args.size}-fit.json"
        packet = dict(hp=HP, sources=[m for _, m in raw], fitted=fitted)
        tmp = dest.with_suffix(".tmp")
        tmp.write_text(json.dumps(packet, separators=(",", ":"), allow_nan=False)+"\n")
        tmp.replace(dest)


if __name__ == "__main__":
    main()
