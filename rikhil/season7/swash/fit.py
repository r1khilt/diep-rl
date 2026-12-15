"""Learn the joint outcomes of continuing with Rapid and switching to Dual.

All actions agree before the recorded camera frame. Splitting by opponent
keeps the two seats of every start and all its correlated histories together.
"""
import base64
import hashlib
import json
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

ROOT = Path("runs/s7")
SEED = 1769500000
VARIANTS = ("last", "attention", "gru", "both")
WIDTH, EPOCHS, FOLDS, REPEATS = 16, 10, 5, 3
STEPS, DIM = 12, 24
# Row of the 3 x 3 joint outcome is Rapid, column is Dual. Both in L/D/W order.
DELTA = torch.tensor([(j - i) / 2 for i in range(3) for j in range(3)])
RISK = torch.tensor([int(j == 0) - int(i == 0) for i in range(3) for j in range(3)]).float()


class Gate(nn.Module):
    def __init__(self, version):
        super().__init__()
        self.stem = nn.Linear(DIM, WIDTH)
        self.cell = nn.GRU(WIDTH, WIDTH, batch_first=True) if version in ("both", "gru") else None
        if version in ("both", "attention"):
            self.key = nn.Linear(WIDTH, WIDTH, bias=False)
            self.query = nn.Linear(WIDTH, WIDTH, bias=False)
            self.value = nn.Linear(WIDTH, WIDTH, bias=False)
        self.head = nn.Linear(WIDTH, 9)

    def forward(self, x):
        h = torch.tanh(self.stem(x))
        if self.cell is not None:
            h = h + self.cell(h)[0]
        last = h[:, -1]
        if hasattr(self, "key"):
            weight = torch.einsum("bh,bth->bt", self.query(last), self.key(h)) / WIDTH**.5
            last = last + torch.einsum("bt,bth->bh", weight.softmax(-1), self.value(h))
        return self.head(last)


def read(path):
    raw = path.read_bytes()
    data = json.loads(raw)
    assert (data["steps"], len(data["channels"])) == (STEPS, DIM)
    rows = data["rows"]
    ids = [r["enemy"] for r in rows]
    assert len(rows) == 3072 and len(set(ids)) == 26
    assert set(r["group"] for r in rows) == {"rivalhalf", "trainedhalf"}
    for a, b in zip(rows[::2], rows[1::2]):
        assert (a["seed"], a["seat"], b["seat"]) == (b["seed"], 0, 1)
        assert (a["enemy"], a["mode"]) == (b["enemy"], b["mode"])
    assert len(set(r["seed"] for r in rows)) * 2 == len(rows)
    missing = np.array([r["x"] is None for r in rows])
    x = np.stack([np.frombuffer(base64.b64decode(r["x"], validate=True), np.int8)
                  if r["x"] else np.zeros(STEPS * DIM, np.int8) for r in rows])
    assert x.shape == (len(rows), STEPS * DIM) and x.min() >= -120 and x.max() <= 120
    assert all(r["alternate"] - r["base"] == r["y"] for r in rows)
    y = torch.tensor([3 * (r["base"] + 1) + r["alternate"] + 1 for r in rows])
    assert torch.equal(DELTA[y], torch.tensor([r["y"] * .5 for r in rows]))
    assert not DELTA[y[missing]].count_nonzero()
    # Interleave each family independently across folds. Never use labels for splits.
    index = {}
    for family in ("rivalhalf", "trainedhalf"):
        block = sorted(set(r["enemy"] for r in rows if r["group"] == family))
        for i, name in enumerate(block):
            assert name not in index
            index[name] = i % FOLDS
    fold = np.array([index[k] for k in ids])
    return hashlib.sha256(raw).hexdigest(), torch.tensor(x.reshape(-1, STEPS, DIM)).float() / 60, y, missing, index, fold


def learn(x, y, train, version, seed):
    torch.manual_seed(seed)
    model = Gate(version)
    opt = torch.optim.AdamW(model.parameters(), lr=.003, weight_decay=.01)
    # Identical minibatch order and augmentation across encoder designs.
    generator = torch.Generator().manual_seed(seed + 1000)
    for _ in range(EPOCHS):
        for ix in train[torch.randperm(len(train), generator=generator)].split(128):
            logits = model(x[ix])
            # Predict paired outcomes, with an explicit penalty on score and loss effects.
            effect = logits.softmax(-1)
            loss = F.cross_entropy(logits, y[ix]) + .8 * F.mse_loss(effect @ DELTA, DELTA[y[ix]])
            loss = loss + .2 * F.mse_loss(effect @ RISK, RISK[y[ix]])
            opt.zero_grad(set_to_none=True)
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 1.)
            opt.step()
    return model.eval()


def fit(path):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    source, x, y, missing, assignment, folds = read(path)
    meta = dict(source=source, steps=STEPS, dim=DIM, seed=SEED, width=WIDTH,
                repeats=REPEATS, epochs=EPOCHS, folds=assignment, variants={})
    for name in VARIANTS:
        cv = torch.zeros((len(y), 9))
        nets = []
        for fold in range(FOLDS + 1):
            full = fold == FOLDS
            train = torch.tensor(np.flatnonzero(~missing & (folds != fold)))
            test = torch.tensor(np.flatnonzero(~missing & (folds == fold))) if not full else train[::111]
            for repeat in range(REPEATS):
                seed = SEED + fold * 10 + repeat
                model = learn(x, y, train, name, seed)
                with torch.no_grad():
                    logits = model(x[test])
                if not full:
                    cv[test] += logits.softmax(-1) / REPEATS
                else:
                    weights = {k: v.flatten().tolist() for k, v in model.state_dict().items()}
                    nets.append(dict(seed=seed, weights=weights, probes=logits.tolist(), inputs=test.tolist()))
        # Only cross-fitted predictions can enter the policy selection stage.
        deltas = cv @ DELTA
        risks = cv @ RISK
        out = np.rint(np.stack([deltas.numpy(), risks.numpy()], axis=1) * 100000).astype(np.int32)
        meta["variants"][name] = dict(nets=nets, oof=out.tolist())
        revert = (deltas - .12 * risks < -.03)
        print(name, "held-opponent reversions", int(revert.sum()), "gain vs Dual",
              float(-DELTA[y][revert].sum()), "extra losses", int(-RISK[y][revert].sum()), flush=True)
    return meta


if __name__ == "__main__":
    p = fit(ROOT / "swash-training.json")
    (ROOT / "swash-fit.json").write_text(json.dumps(p, separators=(",", ":"), allow_nan=False))
