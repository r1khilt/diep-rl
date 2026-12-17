"""Cross-check from Danny's side: his simulator, his PyTorch Booster and his own adapter for Tempo
(danny/booster/sim/src/Headless/External.ts, added in aeb0de7). Same settings as his evaluate.py: his duel
arena format, stock physics, no observation noise, argmax actions, 90 seconds.

    python versus/rival.py [--episodes 200] [--latency 0]      # from rikhil/, needs torch, numpy
                                                               # and a built danny/booster/sim (npx tsup)
"""

import argparse
import copy
import json
import sys
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "danny/booster"))
from diep_rl.configs import HOLDOUT_TANKS  # noqa: E402
from diep_rl.evaluate import load  # noqa: E402
from diep_rl.vecenv import DiepVecEnv  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("--ckpt", default=str(ROOT.parent / "danny/booster/models/fix3_2650.pt"))
p.add_argument("--rival", default="tempo")
p.add_argument("--episodes", type=int, default=200)
p.add_argument("--latency", type=int, default=0, help="ticks of action delay for Danny's agent (his evaluate.py uses 2)")
p.add_argument("--workers", type=int, default=4)
p.add_argument("--seed", type=int, default=17200000)
a = p.parse_args()

model, ck = load(a.ckpt, torch.device("cpu"))
cfg = copy.deepcopy(ck["env"])
cfg.update(mode="duel", slots_per_game=2, learner_slots=1, num_games=16, p_scripted=1.0, bot_skill=[1.0, 1.0],
           dr_scale=0.0, latency_ticks=[a.latency, a.latency], obs_noise=0, obs_drop=0, class_dropout=0.0,
           mask_class_ids=HOLDOUT_TANKS, opponent_tanks=[14], handicap_by_tank={},
           # His adapter for Rikhil's controllers: level-45 Penta Shot, 7/7/7/7/5/0/0/0 in server order.
           external=dict(module=str(ROOT / "season4/agents.js"), weights=json.loads((ROOT / f"models/{a.rival}.json").read_text()),
                         tank=14, build="0/0/0/5/7/7/7/7", name=a.rival))
env = DiepVecEnv(a.workers, cfg, seed=a.seed)
obs, _ = env.reset()
L = np.nonzero(env.is_learner)[0]
results = []
while len(results) < a.episodes:
    act = np.zeros((env.num_slots, 3), np.int32)
    with torch.no_grad():
        act[L] = model.act(torch.from_numpy(obs)[L], deterministic=True, with_value=False)[0].numpy()
    obs, rew, info, done, _ = env.step(act)
    results += [info[i, 0] for i in L[done[L] == 1]]
env.close()
r = np.array(results[:a.episodes])
print(f"{len(r)} games, Danny vs {a.rival}, latency {a.latency}: Danny wins {int((r > 0).sum())}, "
      f"{a.rival} wins {int((r < 0).sum())}, draws {int((r == 0).sum())}")
