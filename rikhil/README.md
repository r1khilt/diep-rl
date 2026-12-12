# Penta Lab

This adapter runs the existing [DiepCustom server](https://github.com/abcxff/diepcustom) in memory. It can test how sensitive a policy is to different assumptions. No live game measurements are included. The browser server on port 8080 is separate.

## Setup

The saved dashboard and four MP4s only need Python 3. Start the server from the repository root.

```sh
cd rikhil
python3 -m http.server 8765 --bind 127.0.0.1 --directory dashboard
```

Open [Penta Lab](http://127.0.0.1:8765/) for the synchronized route replay, matchup matrix and film room. The dashboard reads saved results and starts no training jobs. Run the remaining commands from `rikhil/`.

For training, install Node 22 and run `./setup.sh` in this directory. This downloads [the exact upstream revision](https://github.com/abcxff/diepcustom/tree/fabf3af46b18d203a2eed724e699b5bf9b3447e1), installs its locked dependencies and runs the tests. The nested checkout stays outside the parent Git history. Temporary run logs and intermediate encodings stay local. The published checkpoints, data and MP4s are included.

## Experiment 02 · Relay

After setup, run one local match against the Series 01 controller. Choose a seed and either `small` or `full`. The command prints each player's final level, score, polygon XP, survival and build. Relay remains the default. The third command tries the experimental opening.

```sh
npm run play -- 85001 small
npm run play -- 84001 full
npm run play -- 89001 small candidate
```

[Relay](dashboard/relay.json) uses [Scout](season2/policy.js) to explore, farm and upgrade from Basic through Twin and Triple Shot to Penta Shot. Scout tracks visited cells and estimates movement from its delayed camera view. Relay selects separate parameters for arena sides up to 10,000 units. Only 7,000 and 22,300 were evaluated. To integrate it, instantiate `createScout(weights, sim.profile.side)` once per life, with the parsed Relay JSON and the public map side. Pass the returned function only that player's frame. See [the rollout loop](duel/rollout.js).

| Evaluation | Result |
| --- | --- |
| Solo, full map, normal XP, 16-minute limit | Scout reached level 45 and Penta Shot on 5/5 selection seeds and 5/5 fresh seeds. The combined median was 11m 15s in simulation. |
| Full map against Legacy, four seeds in both seats | 4 wins, 3 losses, 1 draw with Scout, the full-map policy used by Relay |
| Small map against Legacy, ten fresh seeds in both seats | Relay earned 12 wins and 8 losses. Scaling distances alone yielded 4 wins, 15 losses and 1 draw. |

Both 1v1 evaluations started at level 1. Half the small-map games included delay and jitter. Draws include timeouts with both players alive. The results cover a few seeds and one reference opponent. They do not establish optimality or transfer to live play.

### Competing for shapes

Both players share one arena, one population of shapes and normal scoring. Of 760 training games, 460 had two players, including 340 with both starting at level 1. In the [XP race](http://127.0.0.1:8765/#contest), the evaluator counts experience from squares, triangles and pentagons separately from crashers and other rewards. It also counts polygons both players damaged before one collected the XP. These counters are hidden from both controllers.

With Legacy as opponent, Relay was first to 1,000 shape XP in 3 of 20 small games and 3 of 8 full games. Neither player completed Penta Shot in those games. One full-map win ended when Relay reached level 45 before it could upgrade. In eight fresh full-map Relay mirror matches, three of the 16 players completed the upgrade across two games. Games stop at first death or timeout.

The first search used 480 training episodes, gradually lowering the starting level from 30 to 1 and revisiting hard seeds. The final generation missed Penta Shot on all five full-length selection runs, so Relay keeps Scout's original exploration parameters on large maps. The second search used 280 games against recent and historical policies sampled using a 96-game league. It tuned the compact-map parameters. Both searches tune hand-designed controllers.

### Reproduce the experiment

Run the following in order to replace the saved Series 02 weights, metrics and trajectories. Training and evaluation use up to five workers. Re-encoding the fourth video is optional and uses FFmpeg, NumPy, Pillow and macOS fonts.

```sh
node season2/baseline.js
node season2/train.js
node season2/eval.js
node season2/holdout.js
node season2/duels.js
node season2/response.js
node season2/contest.js
mkdir -p runs
python3 duel/episode4.py
```

## Experiment 03 · Strategy search

[The search](season3/search.js) evaluates a finite set of hand-written decision rules. The first round combines four ways to select food, two engagement rules and two movement rules. The next experiment tries three score thresholds for switching back to Relay, with first contact always ending the opening. Only the small-map player changes. Both players still follow the same Penta Shot upgrade path.

Score combines the game outcome with a bounded bonus for the difference in polygon XP. Selection weights the overall average and the weaker of the two opponent matchups equally. Each test panel uses fresh seeds, swapped seats, equal counts against Legacy and Relay, and a 3-minute limit. A candidate qualifies for verification if it improves score, wins and average XP margin while preserving the win–loss balance against each opponent.

| Paired panel | Candidate wins / losses / draws | Relay wins / losses / draws | First to 1,000 shape XP, candidate vs Relay |
| --- | --- | --- | --- |
| Sweep | 9 / 24 / 7 | 25 / 8 / 7 | 24 vs 14 |
| Sweep until 400 score or first contact | 28 / 8 / 4 | 21 / 12 / 7 | 12 vs 12 |

The [short opening](dashboard/candidate.json) qualified on the second panel. Against Relay directly on **24 additional seeds in both seats** it went 11 / 11 / 2 on standard physics and 10 / 12 / 2 with four physics multipliers randomized by up to 5%. There is no clear advantage. Relay remains the default.

To reproduce the 272 selection games, 160 panel games, 48 verification games and the branch example, run these commands after Experiment 02.

```sh
node season3/search.js
node season3/search.js --opening
node season3/verify.js
node season3/branch.js
```

[Branch replay](sim/branch.js) saves a seed, profile, joint input history and verification hash. Restoring a checkpoint replays the prefix, including queued packets, and warms fresh controllers on their own observations. Runtime grows with the prefix length. The [example](season3/branch.js) reproduces Relay's loss on selection seed 57005, then tries Sweep from tick 500. Both branches lost. The [dashboard](http://127.0.0.1:8765/#search) plots the paths. All simulations here use the local TypeScript engine on CPU.

## Experiment 04 · Pick your fights (in progress)

Paused on 2026-12-12 at 02:05. Everything so far used training seeds. **No fresh-seed evaluation has been run, so there is no result yet and Relay is still the default.** The [Series 04 page](http://127.0.0.1:8765/series4.html) shows the saved training log and duel lab.

What the diagnosis found, on 210 games from seeds 91001–91030 on the small map:

- Every Relay death was a knockout. 97% of the damage it took came from the opponent, none from shapes.
- First sight came at a median of 14 seconds, near level 8. Seeing a rival flips Relay into a duel stance and its farming slows about five times. One mirror game held a standoff for 84 seconds.
- In 1,428 [controlled duels](season4/lab.js) between two Relays below level 25, a two-level lead won about 85% of the time and a four-level lead about 97%. Duels at levels 1 to 3 never ended.

What was built:

- [Sentry](season4/sentry.js) is a rule-based controller, frozen in [models/sentry.json](models/sentry.json). It estimates the rival's level from its on-screen radius, attacks with a power edge, otherwise makes a fighting retreat, and tracks incoming bullets in its movement planner. On training seeds it went 30 wins, 3 losses, 7 draws against Relay on the small map and 10, 0, 2 on the full map. These numbers chose its settings and are not evidence.
- [Commander](season4/commander.js) is a small network that picks one of Sentry's five skills every 10 ticks. It was [cloned](season4/imitate.js) from Sentry's rules with 99.7% agreement, then [trained](season4/train.js) with PPO against itself, frozen snapshots and the fixed players. This is reinforcement learning over hand-written skills. Movement, aim and dodging are not learned.
- Training stopped at iteration 78 after 9,360 games and 39.6 million ticks in 1.2 hours on four workers. **It has not shown a gain over the cloned start.** Greedy checks against Relay stayed between 7 and 12 wins of 16 with no trend. Policy entropy rose from 0.55 to 1.27 of a possible 1.61, so the policy is drifting toward random skill choice. Lower the entropy bonus or lengthen the decision interval before resuming.
- Leading shots with an exact constant-velocity intercept was tried and dropped. Even-level duels fell from 87 wins and 23 losses to 69 and 49.

Development games so far, all on training seeds: about 5,100 in logged batches (210 diagnosis, 1,428 duel lab, 2,080 duel-lab sweeps, about 540 trials, 400 demonstrations, 320 trainer smoke test, 76 replay-bank smoke test) plus the 9,360 training games.

To pick up again, from `rikhil/`:

```sh
node --test --test-concurrency=1 test/*.test.js   # 28 pass
npm run dashboard                                 # then open /series4.html
S4_WORKERS=4 node season4/train.js 400            # resumes; touch runs/s4/rl/STOP to stop
```

Training resumes from `runs/s4/rl/state.json`, or from the tracked [checkpoint](models/commander-training.json) on a fresh checkout. Run `node season4/backup.js` before committing so the checkpoint is current. Then freeze and evaluate once, in this order. Seed ranges are 92001+ for selection, 93001+ for the final comparison and 94001+ for verification, and none has been played.

```sh
node season4/freeze.js candidates
node season4/evaluate.js selection runs/s4/rl/C*.json runs/s4/rl/clone.json
node season4/freeze.js challenger
node season4/evaluate.js final
node season4/evaluate.js verify
node season4/bank.js
```

Still to do: the three evaluation stages, the full replay bank, Episode 05 from a verification game, and the results section of the dashboard.

## Simulator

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

Run `npm run dashboard` and open [the Series 01 archive](http://127.0.0.1:8765/series1.html). It displays the saved experiment. The idle label describes this static snapshot. Each matrix cell compares the row generation against the column generation on eight held-out seeds, swapping seats on each seed. A draw gets half a point. The standard and stress splits use different seeds. The small samples are descriptive.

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
