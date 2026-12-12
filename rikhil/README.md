# Offline RL experiments

This adapter runs the existing [DiepCustom server](https://github.com/abcxff/diepcustom) in memory. It can test how sensitive a policy is to different assumptions. No live game measurements are included. The browser server on port 8080 is separate.

## Setup

Run all commands from the `rikhil/` folder. The saved dashboard and videos only need Python 3. From the repository root:

```sh
cd rikhil
python3 -m http.server 8765 --bind 127.0.0.1 --directory dashboard
```

For training, install Node 22 and run `./setup.sh` in this directory. This downloads [the exact upstream revision](https://github.com/abcxff/diepcustom/tree/fabf3af46b18d203a2eed724e699b5bf9b3447e1), installs its locked dependencies and runs the tests. The nested checkout stays outside the parent Git history. Temporary run logs and intermediate encodings stay local. The published checkpoints, data and MP4s are included.

The runner uses esbuild from that lockfile. It compiles trusted local TypeScript in memory and skips the HTTP entry point. Each episode gets fresh module state and a seeded random stream. It captures the server's interval callback and calls it once per step. Other wall-clock timers fail explicitly. Changes to upstream internals such as camera views and timers require rerunning the tests.

## Step a world

```js
import { createEpisode, stressProfile } from './sim/episode.js'

const sim = createEpisode(stressProfile(42, 2))
let frames = sim.observe()
for (let t = 0; t < 250; t++) {
  frames = sim.step(frames.map(frame => frame?.alive ? { dx: 1, aimX: 1, fire: true } : {}))
  if (frames.some(frame => frame && !frame.alive)) break
}
console.log(sim.profile, frames.map(f => f?.score))
```

- Create a new episode to reset. The FFA lobby countdown is skipped. Two server ticks handle spawn and camera initialization before step zero. Each step advances 40 ms. No reward, automatic reset or opponent policy is imposed.
- Send one complete action per player each tick. Movement uses dx and dy in {-1, 0, 1}, positive right and down. Aim uses aimX and aimY in [-1, 1] relative to the last delivered viewport. Buttons fire and alternate are booleans. Optional stat and tank IDs go through normal upgrade checks. Omitted controls are neutral.
- Give each policy only its own returned frame. Before the first delivery its frame is null and commands are ignored. With jitter, frames can repeat or skip ticks. Input packets arriving together use upstream coalescing. Delays are whole ticks. Each direction gets independent uniform integer jitter, clamped to preserve order and prevent early delivery before send.
- Frames use a nominal 1920 × 1080 viewport with a centered origin. They approximate visible objects with rounded positions, sizes, sides and observer-specific colors. They omit child decorations, barrels, map and scoreboard. These are structured features, with no pixel rendering, interpolation or occlusion model. Never feed audit() or the episode profile to a policy. They contain privileged diagnostics.

## Stress assumptions

createEpisode() defaults to a single player, arena side 22300, 1000 shapes, seed 1, zero added delay and unchanged tank definitions. Override players, side, shapes, seed, inputTicks, viewTicks, jitterTicks, movementScale, reloadScale, projectileSpeedScale or damageScale. Scales multiply the corresponding standard tank or barrel definition fields. Larger reloadScale means slower firing.

stressProfile(seed, players) is a synthetic starting distribution. It samples a side length proportional to the square root of population at reset, roughly constant shape density, 0–3 ticks of delay per direction, 0–1 tick jitter and independent ±5% definition changes. These are engineering choices. Arena size stays fixed within an episode. Save sim.profile for replay and reserve unseen seeds and parameter ranges for evaluation.

## Measure trajectory differences

```sh
mkdir -p runs
node sim/probe.js turn > runs/turn.json
node sim/probe.js turn '{"inputTicks":1,"viewTicks":1}' runs/turn.json
```

The first command after mkdir records a local baseline. The second compares two **local** conditions. The default seed places a fresh player in open space. Probes force one player, zero shapes and side 22300. Each starts from rest and lasts two seconds.

| Probe | First second | Second second |
| --- | --- | --- |
| coast | Hold right | Release |
| turn | Hold right | Hold down only |
| recoil | Aim right and fire | Keep aiming right and release fire |

For independent measurements, use an authorized recording with a visible input timestamp, constant zoom, no collisions, no upgrades and no border contact. Measure displacement against the background grid from input onset. Reverse the sign of grid travel and divide by the initial body radius in pixels. Positive x points right and positive y down. Save a JSON object with name, units set to "body-radii", and samples containing ms, x, y as in runs/turn.json. Use strictly increasing timestamps from 0 to 2000 ms, ideally covering both seconds. Pass this file as the final argument.

The comparison interpolates simulated coordinates at each supplied timestamp and reports RMS, peak and final sampled Euclidean error. It does not shift time to hide latency. Sparse references can miss peaks. Repeat trials on separate recordings and keep evaluation data separate from any tuning. Even perfect agreement in these three probes says nothing about drone behavior, opponent strategy, spawn distributions or all matchups.

## Penta Lab • Experiment 01

Historical snapshot. The original pooled training runner carried an enemy targeting timer across games. Its farming outcomes can depend on previous jobs. The current worker resets that timer. Use paired reruns with the fixed engine for comparisons. The combat arena contains no AI crashers.

Run `npm run dashboard` and open [the dashboard](http://127.0.0.1:8765/). It displays the saved experiment. The idle label describes this static snapshot. Each matrix cell compares the row generation against the column generation on eight held-out seeds, swapping seats on each seed. A draw gets half a point. The standard and stress splits use different seeds. The small samples are descriptive.

Use the trained controller locally from the rikhil folder with Node ESM.

```js
import { readFileSync } from 'node:fs'
import { createEpisode } from './sim/episode.js'
import { createPenta } from './duel/progression.js'

const weights = JSON.parse(readFileSync('models/penta.json'))
const sim = createEpisode({ seed: 63000, players: 2, side: 7000, shapes: 100 })
const policies = [createPenta(weights), createPenta()]
let frames = sim.observe()
for (let t = 0; t < 4500; t++) {
  frames = sim.step(policies.map((act,i) => act(frames[i])))
  if (frames.some(f => f && !f.alive)) break
}
console.table(frames.map(({level,score,alive}) => ({level,score,alive})))
```

The controller uses hand-designed features with parameters tuned by cross-entropy policy search. It routes between exploration, shape farming and fighting. It receives rounded arena-relative grid coordinates in addition to the structured camera frame. This assumes reliable localization. Recreate the controller for each life. Only the evaluator reads privileged health and telemetry.

1. `node duel/train.js runs/penta 14` trains the combat expert. Every generation tests 16 candidates on six seeds in both seats against the current mean, historical policies and new samples. Starts are level 45 in a small arena without shapes. Reward includes knockout, speed and health difference. Training stops at 300 ticks. The evaluator uses 900.
2. `node duel/farm-train.js runs/penta` tunes targeting, exploration and engagement with the combat expert frozen. Ten rounds of 12 candidates on four seeds start at level 1 with normal XP, a 7,000-unit arena, 100 shapes and a 1,050-tick horizon. Fitness includes score, health, survival, approximate grid coverage and relative performance. Most training lives end before late upgrades. The route is Basic → Twin → Triple Shot → Penta Shot. The final stat allocation in server order is 7/7/7/7/5/0/0/0.
3. The saved checkpoints are models/combat.json and models/farming.json. To publish a new experiment locally, copy the corresponding checkpoint.json and farm.json from the run folder to those paths and run `node duel/eval.js`. This replaces the saved model and dashboard metrics. `npm run bench` checks two other parameter settings on fresh seeds. The workers default to at most five. The pooled engines support one active match per worker.
4. `node duel/record.js` verifies three selected evaluation outcomes and writes spectator traces in runs/. `python3 duel/export.py` encodes them one at a time with FFmpeg, NumPy, Pillow and macOS fonts. The episodes are plots of simulated movement with synthesized audio. Episode 1 samples every sixth tick. Episodes 2 and 3 show every tick. They are selected examples, not a measure of the win rate.

### Research notes

- [AlphaStar](https://deepmind.google/blog/alphastar-grandmaster-level-in-starcraft-ii-using-multi-agent-reinforcement-learning/) motivates testing a league of historical opponents. The next experiment should reward exposing defensive stalemates and check the resulting policies against old opponents.
- [ScaleMoE, ICML 2026](https://proceedings.mlr.press/v306/ma26an.html) studies expert routing in actor-critic networks. Here the gate is a simple learned distance threshold with explicit rules. A fair comparison would give a learned router and a shared controller the same number of simulation steps.
- [Go-Explore](https://arxiv.org/abs/2004.12919) suggests archiving promising trajectories. The current novelty bonus counts approximate visited cells. A future archive could preserve rare level 30 starts and test whether reaching 45 becomes more reliable. Keep level 1 evaluation separate to catch regressions.
- The [Clay Mathematics Institute update](https://www.claymath.org/news/millennium-prize-problems-update/) distinguishes a formal verification announcement from rigorous human understanding. Here deterministic replay checks validate individual trajectories. Even perfect replay agreement provides no proof of optimal play.
