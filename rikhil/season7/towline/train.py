"""Two-decision fitted policy iteration on paired simulator continuations.

The second decision has full-information returns. For the first decision
use the return of a continuation chosen by a model that never saw this
opponent. This prevents teaching an opening as if its follow-up were chosen
with knowledge of the terminal results. At play time only x is observable.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

ROOT = Path('runs/s7')
ACTIONS = [0, 1, 3, 4, 9, 11]
DIM, UNITS, TOKEN, WIDTH, COUNT = 32, 6, 10, 32, len(ACTIONS)
FEATURES = DIM + UNITS * TOKEN
SEED = 1797770000
STAGES = ['small', 'train', 'more', 'varied']
MODES = ['flat', 'mean', 'attention', 'memory', 'both', 'direct', 'clone']
PARAMS = dict(units=WIDTH, epochs=12, repeats=2, batch=192, rate=.003, margin=.035)
# Reflect the entire arena about the x axis. Both camera times, the
# previous action and all return columns must transform together.
SIGN = [4, 6, 8, 10, 12, 23, 27, 29] + [DIM + j * TOKEN + k for j in range(UNITS) for k in (2, 4)]
SWAP = [0, 1, 3, 2, 4, 5]
LEFT, RIGHT = [round(63 * c / 11) for c in [3, 4]]


def parse(data):
    assert data['stage'] in STAGES and data['actions'] == ACTIONS
    n = len(data['samples'])
    assert 3 <= n <= data['usage']['starts']
    a = np.zeros((n, 1 + COUNT, FEATURES), dtype=np.int8)
    y = np.empty((n, COUNT, COUNT), dtype=np.float32)
    valid = np.zeros((n, COUNT), dtype=bool)
    group = np.empty(n, dtype=np.int64)

    def unpack(packet):
        raw = base64.b64decode(packet, validate=True)
        assert len(raw) == FEATURES
        return np.frombuffer(raw, np.int8)

    for i, (fold, start, branches) in enumerate(data['samples']):
        assert 0 <= fold < 3 and len(branches) == COUNT
        group[i] = fold
        a[i, 0] = unpack(start)
        assert a[i, 0, 0] == 0 and a[i, 0, 31] == 0
        for j, (late, scores) in enumerate(branches):
            assert len(scores) == (COUNT if late else 1)
            assert all(s in (-1, 0, 1) for s in scores)
            y[i, j] = np.asarray(scores) * .5
            if late:
                valid[i, j] = True
                a[i, j+1] = unpack(late)
                assert a[i, j+1, 0] == 63
                assert a[i, j+1, 31] == round(63 * ACTIONS[j] / 11)
    assert set(group) == {0, 1, 2}
    assert valid.sum() == data['usage']['secondCount']
    assert n * COUNT + valid.sum() * (COUNT - 1) + data['usage']['starts'] - n == data['usage']['jobs']
    assert a.min() >= -126 and a.max() <= 126
    assert np.isin(a[:, :, DIM::TOKEN], [0, 63]).all()
    return torch.tensor(a), torch.tensor(y), torch.tensor(valid), torch.tensor(group)


def reflect(x, y):
    v = x.clone()
    v[..., SIGN] *= -1
    old = x[..., 31]
    v[..., 31] = torch.where(old == LEFT, RIGHT, torch.where(old == RIGHT, LEFT, old))
    return v, y[..., SWAP]


class Policy(nn.Module):
    def __init__(self, kind):
        super().__init__()
        self.stem = nn.Linear(DIM, WIDTH)
        if kind != 'flat':
            self.token = nn.Linear(TOKEN, WIDTH)
        if kind in ('attention', 'both', 'direct', 'clone'):
            self.key = nn.Linear(WIDTH, WIDTH, bias=False)
            self.query = nn.Linear(WIDTH, WIDTH, bias=False)
        if kind in ('memory', 'both', 'direct', 'clone'):
            self.gru = nn.GRU(WIDTH, WIDTH, batch_first=True)
        self.post = nn.Linear(WIDTH, WIDTH)
        self.head = nn.Linear(WIDTH, COUNT)

    def encode(self, x):
        h = self.stem(x[..., :DIM]).tanh()
        if hasattr(self, 'token'):
            raw = x[..., DIM:].reshape(*h.shape[:-1], UNITS, TOKEN)
            mask = raw[..., 0] > 0
            items = self.token(raw).tanh()
            if hasattr(self, 'key'):
                score = (self.query(h).unsqueeze(-2) * self.key(items)).sum(-1) / WIDTH**.5
                w = score.masked_fill(~mask, -1e4).softmax(-1) * mask.float()
            else:
                w = mask.float() / mask.sum(-1, keepdim=True).clamp(min=1)
            h = h + (items * w.unsqueeze(-1)).sum(-2)
        return h

    def forward(self, x):
        h = self.encode(x.float() / 63)
        if hasattr(self, 'gru'):
            h = h + self.gru(h)[0]
        h = h[:, -1]
        return self.head(h + self.post(h).tanh())


def objective(logits, values, clone=False):
    if clone:
        ties = (values == values.amax(-1, keepdim=True)).float()
        return F.cross_entropy(logits, ties / ties.sum(-1, keepdim=True))
    # Centering removes each start's common difficulty. Only differences in
    # expected return affect the residual policy.
    q = logits - logits.mean(-1, keepdim=True)
    target = values - values.mean(-1, keepdim=True)
    return F.mse_loss(q, target)


def fit(kind, phase, x, y, seed, hp):
    torch.manual_seed(seed)
    m = Policy(kind)
    optimizer = torch.optim.AdamW(m.parameters(), lr=hp['rate'], weight_decay=.01)
    gen = torch.Generator().manual_seed(seed+100000)
    history = []
    for _ in range(hp['epochs']):
        loss_sum = 0.
        for idx in torch.randperm(len(x), generator=gen).split(hp['batch']):
            xx, yy = x[idx], y[idx]
            alt = torch.rand(len(xx), generator=gen) < .5
            xx[alt], yy[alt] = reflect(xx[alt], yy[alt])
            loss = objective(m(xx), yy, kind == 'clone')
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            nn.utils.clip_grad_norm_(m.parameters(), 1.)
            optimizer.step()
            loss_sum += loss.item() * len(idx)
        history.append(loss_sum / len(x))
    assert np.isfinite(history).all() and phase in ('early', 'late')
    return m.eval(), history


def pick(values, margin):
    best = values.argmax(-1)
    return torch.where(values.amax(-1) > values[:, 0] + margin, best, 0)


def later(a, y, available, group):
    rows, actions = torch.where(available)
    x = torch.stack([a[rows, 0], a[rows, actions + 1]], 1)
    return x, y[rows, actions], group[rows], rows, actions


def continuation(late, y, hp):
    x, z, folds, row, col = late
    q = torch.zeros(len(x), COUNT)
    # Grouped cross-fitting. Predict exactly once for each possible prefix.
    with torch.enable_grad():
        for k in range(3):
            test = folds == k
            assert test.any() and (~test).any()
            m, _ = fit('both', 'late', x[~test], z[~test], SEED+80+k, hp)
            with torch.no_grad():
                q[test] = m(x[test])
    policy = torch.zeros(y.shape[:2], dtype=torch.long)
    policy[row, col] = pick(q, hp['margin'])
    values = y.gather(-1, policy.unsqueeze(-1)).squeeze(-1)
    return values, policy


def train(stage):
    assert stage in STAGES
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    raw = (ROOT / ('towline-tensors-' + stage + '.json')).read_bytes()
    data = json.loads(raw)
    assert data['stage'] == stage
    a, y, available, folds = parse(data)
    late = later(a, y, available, folds)
    hp = dict(PARAMS)
    start, selected = continuation(late, y, hp)
    result = dict(stage=stage, source=hashlib.sha256(raw).hexdigest(), seed=SEED, hp=hp,
                  actions=ACTIONS, usage=data['usage'], parts=data['parts'],
                  assignments=torch.bincount(folds).tolist(),
                  choices=torch.bincount(selected[available], minlength=COUNT).tolist(), models={})
    for name in MODES:
        early = (a[:, :1], y[:, :, 0] if name == 'direct' else start)
        arms = {}
        for i, (phase, (x, z)) in enumerate([('early', early), ('late', late[:2])]):
            # Direct isolates the training target for decision one.
            if phase == 'late' and name == 'direct':
                continue
            nets = []
            for rep in range(hp['repeats']):
                seed = SEED + 10*i + rep
                model, loss = fit(name, phase, x, z, seed, hp)
                ix = torch.linspace(0, len(x)-1, 11).long()
                with torch.no_grad():
                    probes = model(x[ix]).tolist()
                weights = {k: v.flatten().tolist() for k, v in model.state_dict().items()}
                nets.append(dict(seed=seed, loss=loss, w=weights, probes=probes))
            arms[phase] = dict(x=x[ix].tolist(), nets=nets)
        result['models'][name] = arms
        print(stage, name, 'rows', len(a), len(late[0]), 'last loss',
              round(arms['early']['nets'][0]['loss'][-1], 6), flush=True)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('stage', choices=STAGES)
    args = parser.parse_args()
    archive = train(args.stage)
    (ROOT / ('towline-fit-' + args.stage + '.json')).write_text(json.dumps(archive, separators=(',', ':'), allow_nan=False))
