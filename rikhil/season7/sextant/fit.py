"""Predict counterfactual advantages over a frozen pilot using a camera prefix."""
from pathlib import Path
import hashlib
import json
import math
import sys
import numpy as np
import torch
from torch import nn

torch.set_num_threads(1)
torch.set_num_interop_threads(1)
torch.use_deterministic_algorithms(True)
ROOT = Path("runs/s7")
D = 24
MODES = ("scalar", "mean", "attention", "recurrent", "mean_gru", "full")
SEED = 1518000000


def load(stage):
    source = ROOT / f"sextant-{stage}-data.json"
    data = json.loads(source.read_text())
    assert data["stage"] == stage and len(data["actions"]) == 7
    data["sha256"] = hashlib.sha256(source.read_bytes()).hexdigest()
    return data


def tensors(samples):
    n = len(samples)
    scalars = np.zeros((n, 8, 18), dtype=np.float32)
    entities = np.zeros((n, 8, 10, 10), dtype=np.float32)
    frames = np.zeros((n, 8), dtype=bool)
    mask = np.zeros((n, 8, 10), dtype=bool)
    targets = np.empty((n, 7, 2), dtype=np.float32)
    for i, (seq, outcomes) in enumerate(samples):
        assert (len(outcomes) == 7 and 4 <= len(seq) <= 8) or (len(outcomes) == 1 and not seq)
        targets[i] = outcomes
        for j, (x, objects) in enumerate(seq, start=8-len(seq)):
            scalars[i, j] = x
            frames[i, j] = True
            if objects:
                entities[i, j, :len(objects)] = objects
                mask[i, j, :len(objects)] = True
    scalars /= 60
    entities /= 60
    assert np.isfinite(targets).all()
    return tuple(map(torch.from_numpy, (scalars, entities, frames, mask, targets)))


class Value(nn.Module):
    def __init__(self, mode):
        super().__init__()
        self.mode = mode
        # All ablations initialize the same layers before choosing which to use.
        self.state = nn.Linear(18, D)
        self.token = nn.Linear(10, D)
        self.query = nn.Linear(18, D)
        self.mix = nn.Linear(D, D, bias=False)
        self.cell = nn.GRUCell(D, D)
        self.out = nn.Linear(D, 7)

    def forward(self, x, objects, valid, mask):
        memory = self.mode in ("recurrent", "mean_gru", "full")
        if not memory:
            x, objects, mask = x[:, -1:], objects[:, -1:], mask[:, -1:]
        state = self.state(x)
        if self.mode not in ("scalar", "recurrent"):
            tokens = torch.tanh(self.token(objects))
            if self.mode in ("attention", "full"):
                scores = (tokens * self.query(x).unsqueeze(-2)).sum(-1) / math.sqrt(D)
                weights = torch.softmax(scores.masked_fill(~mask, -1e6), -1) * mask
            else:
                weights = mask / mask.sum(-1, keepdim=True).clamp_min(1)
            state = state + self.mix((tokens * weights.unsqueeze(-1)).sum(-2))
        state = torch.tanh(state)
        z = state[:, -1]
        if memory:
            h = torch.zeros_like(z)
            for t in range(state.size(1)):
                h = torch.where(valid[:, t:t+1], self.cell(state[:, t], h), h)
            z = z + h
        q = self.out(z)
        return q - q.mean(-1, keepdim=True)

    def export(self):
        use = {"state", "out"}
        if self.mode in ("recurrent", "mean_gru", "full"):
            use.add("cell")
        if self.mode not in ("scalar", "recurrent"):
            use.update(("token", "mix"))
        if self.mode in ("attention", "full"):
            use.add("query")
        return {k: v.tolist() for k, v in self.state_dict().items() if k.split(".")[0] in use}


def predict(net, data):
    with torch.no_grad():
        return torch.cat([net(*(a[idx] for a in data[:4])) for idx in torch.arange(len(data[0])).split(256)])


def train_one(mode, data, dev, seed, epochs, batch):
    torch.manual_seed(seed)
    net = Value(mode)
    opt = torch.optim.AdamW(net.parameters(), lr=.006, weight_decay=.025)
    # One decision per game. Full-information, centered Monte Carlo targets.
    # The exact terminal score is the only objective. No health or identity inputs.
    points = (data[-1][:, :, 0]+1)*.5
    targets = points - points.mean(-1, keepdim=True)
    sampler = torch.Generator().manual_seed(seed+100)
    for epoch in range(epochs):
        for group in opt.param_groups:
            group["lr"] = .006 * (.15 + .85*(1+math.cos(math.pi*epoch/epochs))/2)
        for idx in torch.randperm(len(points), generator=sampler).split(batch):
            q = net(*(a[idx] for a in data[:4]))
            loss = nn.functional.mse_loss(q, targets[idx])
            opt.zero_grad(set_to_none=True)
            loss.backward()
            nn.utils.clip_grad_norm_(net.parameters(), 1.)
            opt.step()
    return net.export(), predict(net, dev)


def fit(label):
    pilot = label == "pilot"
    train = load("pilot" if pilot else "train")
    dev = train if pilot else load("dev")
    if pilot:
        train_rows = [r for r, hold in zip(train["samples"], train["hold"], strict=True) if not hold]
        dev_rows = [r for r, hold in zip(train["samples"], train["hold"], strict=True) if hold]
    else:
        train_rows, dev_rows = train["samples"], dev["samples"]
    # Only active rows permit a choice. Disabled rows retain their complete
    # ground truth in the development score including any losses and draws.
    active = [r for r in train_rows if r[0]]
    x = tensors(active)
    y = tensors(dev_rows)
    seeds = [SEED+i for i in range(2 if pilot else 3)]
    epochs, batch = (24, 96) if pilot else (18, 256)
    pts = (y[-1][:, :, 0]+1)/2
    pts_train = (x[-1][:, :, 0]+1)/2
    first = x[0][:, -1, :4].argmax(-1)
    family = torch.stack([pts_train[first == k].mean(0) for k in range(4)])
    assert torch.isfinite(family).all()
    family = family - family.mean(-1, keepdim=True)
    models = {}
    indices = torch.where(y[2][:, -1])[0]
    example = [int(indices[0]), int(indices[len(indices)//2]), int(indices[-1])]
    def log(mode, model, q):
        choices = torch.where(y[2][:, -1], q.argmax(-1), 0)
        result = pts[torch.arange(len(choices)), choices]
        score = float(result.double().mean())
        models[mode] = dict(mode=mode, **model, trace=q[example].tolist(), choices=choices.tolist(), score=score)
        print(mode, score, "counts", choices.bincount(minlength=7).tolist(), flush=True)
    print("train", len(active), "eligible of", len(train_rows), "dev", len(dev_rows),
          "base", float(pts[:, 0].mean()), "oracle", float(pts.max(-1).values.mean()), flush=True)
    log("family", dict(table=family.tolist()), family[y[0][:, -1, :4].argmax(-1)])
    for mode in MODES:
        nets, predictions = zip(*(train_one(mode, x, y, s, epochs, batch) for s in seeds))
        log(mode, dict(nets=nets), torch.stack(predictions).mean(0))
    artifact = dict(label=label, modes=list(models), models=models, width=D, batch=batch, epochs=epochs,
                    example=example, seeds=seeds, train=len(train_rows), eligible=len(active),
                    dev=len(dev_rows), torch=torch.__version__, sha256=[train["sha256"], dev["sha256"]])
    path = ROOT / f"sextant-{label}-fit.json"
    path.write_text(json.dumps(artifact, separators=(",", ":"), allow_nan=False))


if __name__ == "__main__":
    if sys.argv[1:] not in (["pilot"], ["scale"]):
        raise ValueError("Expected pilot or scale")
    fit(sys.argv[1])
