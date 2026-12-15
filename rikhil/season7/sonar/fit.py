"""Train three matched camera sequence classifiers. CPU PyTorch only."""
import json
import sys
import hashlib
from pathlib import Path
import torch
from torch import nn

torch.set_num_threads(1)
root = Path("runs/s7")
if sys.argv[1:] not in ([], ["scale"]):
    raise ValueError("Expected no arguments for pilot or scale")
scaled = len(sys.argv) > 1
prefix = "sonar-scale" if scaled else "sonar"
source = root / f"{prefix}-data.json"
data = json.loads(source.read_text())
examples = [e for e in data["examples"] if e["rows"]]
x = torch.zeros(len(examples), 12, 12, 11)
y = torch.tensor([e["y"] for e in examples], dtype=torch.float)
for i, e in enumerate(examples):
    for j, row in enumerate(e["rows"]):
        x[i, j, :len(row)] = torch.tensor(row)
mask = x[..., 0] > 0


class Router(nn.Module):
    def __init__(self, mode):
        super().__init__()
        self.mode = mode
        self.encode = nn.Linear(11, 10)
        self.key = nn.Linear(10, 1, bias=False)
        self.hidden = nn.RNN(10, 10, batch_first=True)
        self.out = nn.Linear(10, 1)

    def forward(self, a, valid):
        v = torch.tanh(self.encode(a))
        logits = self.key(v).squeeze(-1)
        if self.mode == "mean":
            logits = logits * 0
        att = torch.softmax(logits.masked_fill(~valid, -1e6), -1)
        pooled = (v * att.unsqueeze(-1)).sum(-2)
        if self.mode == "frame":
            pooled = pooled.reshape(-1, 1, 10)
        h, _ = self.hidden(pooled)
        return self.out(h).reshape(len(a), 12)


for mode in ["full", "mean", "frame"]:
    torch.manual_seed(1420000000)
    net = Router(mode)
    opt = torch.optim.Adam(net.parameters(), lr=.009)
    for epoch in range(28):
        for idx in torch.randperm(len(x)).split(64):
            pred = net(x[idx], mask[idx])
            active = mask[idx].any(-1)
            loss = nn.functional.binary_cross_entropy_with_logits(
                pred[active], y[idx, None].expand_as(pred)[active])
            opt.zero_grad()
            loss.backward()
            opt.step()
    sample = next(i for i,e in enumerate(examples) if len(e["rows"]) == 12 and len(e["rows"][0]) >= 4)
    model = {k: v.tolist() for k,v in net.state_dict().items()}
    trace = net(x[sample:sample+1], mask[sample:sample+1]).sigmoid()[0].tolist()
    (root / f"{prefix}-{mode}.json").write_text(json.dumps(
        dict(mode=mode, model=model, trace=trace), separators=(',', ':')))
    print(mode, len(x), loss.item())
(root / f"{prefix}-fixture.json").write_text(json.dumps(examples[sample]["rows"], separators=(',', ':')))

if scaled:
    evidence = dict(seed=1423000000, n=data["n"], usage=data["usage"], limit=180,
                    nonempty=len(x), aimLabels=int(y.sum()), frames=int(mask.any(-1).sum()),
                    tokens=int(mask.sum()), epochs=28, batch=64, torch=torch.__version__,
                    examplesSHA256=hashlib.sha256(json.dumps(data["examples"], separators=(',', ':')).encode()).hexdigest())
    (root / "sonar-scale-training.json").write_text(json.dumps(evidence))
