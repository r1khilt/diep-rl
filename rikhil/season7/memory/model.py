"""Small trainable residual controller. Entities, recurrence and depth are switchable."""
import torch
from torch import nn
import math

FEATURES, OBJECTS, DIM, ACTIONS = 40, 16, 16, 11
WIDTH = FEATURES + OBJECTS * DIM
VARIANTS = ('mlp', 'attention', 'gru', 'both', 'depth')

class Pilot(nn.Module):
    def __init__(self, variant, hidden=32, prior=1.6):
        super().__init__()
        if variant not in VARIANTS or hidden % 2 or not 4 <= hidden <= 256:
            raise ValueError('Unknown architecture or illegal head width')
        self.hidden = h = hidden
        self.attention = variant in ('attention', 'both', 'depth')
        self.recurrent = variant in ('gru', 'both', 'depth')
        self.depth = variant == 'depth'
        # Shared layers come first for common initialization across conditions.
        self.stem = nn.Linear(FEATURES, h)
        self.ff = nn.Linear(h, h)
        self.policy = nn.Linear(h, ACTIONS)
        self.critic = nn.Linear(h, 1)
        with torch.no_grad():
            self.policy.weight.mul_(.1)
            self.policy.bias.zero_()
            self.policy.bias[0] = prior
        if self.attention:
            self.kv = nn.Linear(DIM, 2*h)
            self.query = nn.Linear(h, h)
            self.mix = nn.Linear(h, h, bias=False)
        if self.recurrent:
            self.gru = nn.GRU(h, h, batch_first=True)
        if self.depth:
            self.depth_query = nn.Parameter(torch.zeros(h))

    def forward(self, x):
        batch, time = x.shape[:2]
        h = self.hidden
        stem = self.stem(x[..., :FEATURES]).tanh()
        res = stem
        if self.attention:
            groups = batch*time
            obj = x[..., FEATURES:].reshape(groups, OBJECTS, DIM)
            q = self.query(stem).reshape(groups, 2, 1, h//2)
            # Mask all padding. An always-valid zero key/value means
            # the network can choose to ignore even a nonempty view.
            kv = self.kv(obj).reshape(groups, OBJECTS, 2, 2, h//2)
            k, v = (p.transpose(1,2) for p in kv.unbind(2))
            scores = (k*q).sum(-1) / math.sqrt(h//2)
            scores = scores.masked_fill(obj[:, None, :, 0] == 0, -1e8)
            scores = torch.cat((scores, torch.zeros_like(scores[..., :1])), dim=-1)
            weights = scores.softmax(-1)[..., :-1]
            view = (v*weights[..., None]).sum(2).reshape(batch, time, h)
            res = stem + self.mix(view)
        delta = self.ff(res).tanh()
        read = res + delta
        hidden = None
        if self.recurrent:
            hidden, _ = self.gru(read)
            if self.depth:
                stack = torch.stack((stem, res, delta, hidden), 2)
                norm = stack * (stack.square().mean(-1, keepdim=True)+1e-5).rsqrt()
                weight = (norm*self.depth_query).sum(-1).softmax(-1)
                read = 4 * (weight[...,None]*stack).sum(2)
            else:
                read = read + hidden
        return self.policy(read), self.critic(read).squeeze(-1), hidden

    def export(self, stride):
        return dict(hidden=self.hidden, stride=stride, attention=self.attention,
                    recurrent=self.recurrent, depth=self.depth,
                    weights={k:v.detach().cpu().flatten().tolist() for k,v in self.state_dict().items()})

    def restore(self, network):
        target = self.state_dict()
        self.load_state_dict({k:torch.tensor(v).reshape(target[k].shape) for k,v in network['weights'].items()})
