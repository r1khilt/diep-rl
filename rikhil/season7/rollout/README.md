# Single-decision rollout policy improvement

How much is one decision worth if the same pilot takes over afterward? Each eligible start generates eleven games. They share the seed, seat, camera observations and actions up to a predetermined decision. At that point one game keeps Strand and ten try each of the other [Briar tactics](../briar/index.js) for one option interval. All branches then revert to Strand. The candidate never observes the true health of the other player or any simulator state.

The earlier [Briar](../briar/README.md) collection randomized later decisions. Here all labels refer to a common continuation policy. Comparing realized outcomes estimates the advantage of each action at the sampled camera history. The estimator covers deviations from Strand. Repeatedly applying the learned action can bring the bot to states it never saw during collection.

## Pilot results

The first run used three evolving Auto Trappers, four camera settings, three layouts per cell and both seats. A seed determines which of the first six decisions to intervene on. Nine of the 72 seat assignments ended too soon. The 63 eligible groups plus nine singletons cost 702 games and 582,997 ticks. In 23 groups some action changed the terminal outcome. The verifier checks the full common prefix including time, actions, packed observations and training-only potential. Every changed branch must pick the assigned action and return to action zero afterward.

All seven fits use identical starts and two initialization seeds. The primary loss regresses the difference between each action and the pilot on the corresponding difference in terminal returns. Finish adds small time and draw-health terms. Greedy optimizes the exact expected advantage of a softmax over all observed options with a small penalty for overriding Strand. The value head learns the pilot return. No model needs a bootstrapped value for an untried action.

| Policy | Four settings, 48 games | Fresh six settings, 72 games | CPU µs/frame |
| --- | ---: | ---: | ---: |
| Strand | 89.58% | 74.31% | 46.70 |
| Range | 87.50% | 88.89% | 53.37 |
| Close | 81.25% | 68.06% | 51.49 |
| Flat | 94.79% | 76.39% | 51.53 |
| Eye, entity attention | 86.46% | — | 51.82 |
| State, GRU | 92.71% | 76.39% | 50.65 |
| Joint, attention and GRU | 85.42% | 75.00% | 52.82 |
| Layers, learned depth readout | 84.38% | 76.39% | 52.23 |
| Finish | 82.29% | — | 51.48 |
| Greedy | 85.42% | — | 53.62 |

The same two evolving opponents excluded from fitting appear in both comparisons. The second comparison adds two settings where only the bot is delayed. Different schedules preclude a direct cross-column comparison. Scores count draws as half. Timings are medians over five passes on 7,631 delivered frames. Python and JavaScript agreed on all 658 probe decisions.

On ten additional mutations of those two opponents, with 120 games per bot, Range won 116, drew two and lost two. Strand won 78, drew two and lost 40. Greedy scored 75.83%, the highest of the learned policies in that smaller lineup. On a different base pilot, Zenith Plain, applying a closing move after tick 600 scored 96.33% against five evolved opponents compared with 94.00% for no intervention. Early gains on a single panel are unreliable. The pilot study does not establish a new general-purpose default.

## Transfer across Trapper classes

The [wider comparison](../../dashboard/studies.html?study=rolloutbroader) used five generated pilots per class for Auto Trapper, Tri-Trapper, Trapper and Overtrapper. Each arm played 240 games on the same starts across three timing settings. Balance won 234, drew six and lost none. Track won 234, drew five and lost one. The unmodified Zenith Plain won 217, drew eight and lost 15. Balance's gain of 6.67 points over Plain had a 95% interval of 5.00 to 8.33 points over starts and 1.67 to 12.92 points over opponents. The half-point total difference between Balance and Track gives little reason to prefer one to the other on this panel. These are fixed responses and do not use the seven learned value functions.

## Reproduction

Use Node 26.5 and Python with NumPy and CPU PyTorch from `rikhil/`. Raw trajectories remain local. The portable archive records hashes, training histories, exported networks and parity probes.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/rollout/data.js run rollpilot
OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 -B season7/rollout/learn.py rollpilot
node season7/rollout/archive.js verify rollpilot
node season7/rollout/recipe.js report pilot repeat single shift switch broader
npm run duel -- 2008300000 Snare arena 0 15 RolloutFlat
node --test --test-concurrency=1 test/rollout.test.js
```

Use `archive.js export rollpilot` to assemble a fresh archive in a clean directory without a published fit. Verification reads the published file. Changing the runtime or platform can change simulated trajectories, timings and hashes. Use `recipe.js run` on a clean checkout to repeat the evaluation schedules and `recipe.js cost` for timing.

For larger collections, replace the stage with `rollfirst`, `rollhard` or `rolllate`. The stages intervene at the first decision, an index among the first seven, or an index among the first twelve, respectively. Their upper limits are 34,848, 104,544 and 79,200 games. Use `data.js show rollhard` to inspect the limits without running an experiment. Local training requires no API credentials.
