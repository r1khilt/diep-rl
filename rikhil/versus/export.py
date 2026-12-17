"""Export the actor of Danny's PPO Booster for the JS port in versus/booster.js.

    python versus/export.py                       # writes models/danny-fix3-2650.{json,f32}
    python versus/export.py --check obs.json      # prints reference logits from Danny's own model.py

Needs torch and numpy. Run from rikhil/. Only the actor and the three action heads
are exported; the critic is unused at play time.
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "danny/booster"))
from diep_rl.model import Policy, upgrade_checkpoint  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("--ckpt", default=str(ROOT.parent / "danny/booster/models/fix3_2650.pt"))
p.add_argument("--out", default=str(ROOT / "models/danny-fix3-2650"))
p.add_argument("--check", help="JSON list of observation vectors; prints Danny's logits for each")
a = p.parse_args()

ck = upgrade_checkpoint(torch.load(a.ckpt, map_location="cpu", weights_only=True))
model = Policy(ck["layout"], ck["n_move"], ck["n_aim"], hidden=ck["hidden"], legacy_pool=not ck.get("pool_fix"))
model.load_state_dict(ck["model"])
model.eval()

if a.check:
    obs = torch.tensor(json.load(open(a.check)), dtype=torch.float32)
    with torch.no_grad():
        h = model.actor(obs)
        out = [torch.cat([model.move(h), model.aim(h), model.fire(h)], -1)[i].tolist() for i in range(len(obs))]
    json.dump(out, sys.stdout)
    sys.exit()

keep = [k for k in ck["model"] if k.startswith("actor.") or k.split(".")[0] in ("move", "aim", "fire")]
tensors = [(k, list(ck["model"][k].shape)) for k in keep]
blob = np.concatenate([ck["model"][k].float().numpy().ravel() for k in keep]).astype("<f4")
meta = {
    "source": "danny/booster/models/%s (update %d, %d steps)" % (Path(a.ckpt).name, ck["update"], ck["global_step"]),
    "layout": ck["layout"], "n_move": ck["n_move"], "n_aim": ck["n_aim"], "hidden": ck["hidden"],
    "pool_fix": bool(ck.get("pool_fix")), "obs_version": ck.get("obs_version", 1),
    "frame_skip": ck["env"]["frame_skip"], "build": ck["env"]["agent_build"], "path": ck["env"]["agent_path"],
    "mask_class_ids": ck["env"]["mask_class_ids"], "tensors": tensors,
}
assert meta["pool_fix"], "legacy pooling is not ported"
Path(a.out + ".f32").write_bytes(blob.tobytes())
Path(a.out + ".json").write_text(json.dumps(meta, indent=1) + "\n")
print(f"wrote {a.out}.f32 ({blob.size} floats) and {a.out}.json")
