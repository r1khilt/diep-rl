# Towline · two consecutive decisions against Factory

A control rule recognizes a Factory only after observing both a square body and an escort. The first choice needs a fresh sighting at or after tick 14. A second fresh sighting at least 82 ticks later can trigger one more choice. Each tactic runs for at most 82 ticks. Outside these windows, the frozen pilot controls the player. The pilot also receives all delivered frames during an intervention.

Each decision gets 32 quantized scalar features and up to six ten-value entity rows. Inputs describe the visible body and escorts, estimated velocities, the current aim and movement, observed releases, our health, arena geometry and build speed. Policy code receives no opponent identity, schedule, simulator state, seat, seed or terminal score.

## Which tactics are worth trying?

The [opening screen](http://127.0.0.1:8765/studies.html?study=towlinetrial) uses the same choice for both decisions, five full-rate settings with four starts per opponent and setting, and both seats. Every policy faces School, Kitehawk and Osprey. Keep leaves the original action unchanged. Screen targets a nearby escort in preference to the body. Guard requires that escort to approach closely. Body always targets the hull. Rush, Left, Right, Wide, Close, Retreat and Split steer without altering aim. Cross combines lateral pressure and body tracking.

| Trial | Games per policy | Keep | Screen | Difference in points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Vortex | 120 | 50.00% | 55.83% | +5.83 [−2.50, +13.33] |
| [Two](http://127.0.0.1:8765/studies.html?study=towlinetwo) | 120 | 62.50% | 64.17% | +1.67 [−6.67, +10.00] |
| [Vortex against six different pilots](http://127.0.0.1:8765/studies.html?study=towlinecross) | 240 | 70.83% | 70.21% | −0.63 [−6.25, +4.79] |

On the [One build](http://127.0.0.1:8765/studies.html?study=towlineone), Screen scored 66.67% versus 68.33% for Keep over 120 games each. On [two-tick delivery](http://127.0.0.1:8765/studies.html?study=towlinehalf) with Vortex, Screen scored 70.83% versus 69.10% in 144 games each. Neither difference excluded a tie.

The first trial suggested keeping Screen and Guard for learning. The six-rival result argues against enabling Screen unconditionally. Draws count for half. The intervals resample paired starts within each opponent and condition and do not correct for the selection of a tactic.

## Collecting alternatives

[tree.js](tree.js) simulates every first action. For each resulting history that reaches the second choice it plays all available continuations. When no further action is possible, only one simulation is needed. Every replay starts from tick zero and verifies the exact decision ticks and feature bytes before accepting a result. This gives a full matrix of scores for the restricted choices with the frozen rival and the given randomness. Future states under other choices belong only to the training data. A new deployed policy must choose before seeing the outcome.

The smoke test ran 36 games. The initial six-action pilot ran 2,422 games on 72 opening seats. Sixty-four openings had at least two different terminal results. That pilot used Keep, Rush, Left, Right, Split and Body. The larger study replaces the last two with Guard and Screen. A large number of informative openings need not imply the visible observations predict which continuation wins.

Run these commands from `rikhil/` with the pinned simulator. The archive contains the small training trees and the evaluation records. The last two commands recollect the trees in a fresh checkout.

```sh
node season7/towline/panel.js report trial two cross one half
node --test --test-concurrency=1 test/towline.test.js
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/towline/plan.js run smoke
node season7/towline/plan.js run pilot
```

For a fresh larger collection run `node season7/towline/plan.js run small 0 2` for both starter shards or `node season7/towline/plan.js run train 0 12` for the 12 training shards. Each observation tree stays within one shard and both seats stay together. `node season7/towline/plan.js pack train 0 6 272` builds a local standalone package for the first six shards. Packaging starts no machines and requires no credentials.

## Learning an opening and a follow-up

The small collection contains 11,239 simulated games from 324 opening seats. Some first choices end the match before a second choice becomes available. Of 1,944 possible first branches, 1,859 reached a second decision. At least two terminal outcomes occurred on 309 of the 324 openings. The two controls are the original pilot and the fixed Screen rule.

For each late decision the training targets are the centered terminal scores of all six options. The first decision uses a fitted continuation value. We withhold one Factory opponent at a time, fit the late controller on the other two, and look up the actual return of its selected continuation for each first branch. All starts, seats and builds for the withheld opponent stay together. An opening has no access to the best possible continuation in hindsight. Direct uses an unmodified follow-up when making its opening targets, then deploys the ordinary late predictor. Clone learns the tied best actions by cross-entropy.

The neural controllers use 32 hidden units, two independent initializations, AdamW and twelve epochs. The late network can remember the first observation through a GRU. Attention scores up to six visible escorts from the current summary and adds their weighted representation to the summary. Mean replaces attention by an average. Memory averages the entities and adds recurrence. Flat only receives the 32 summary features. Each action-value model retains the pilot unless a predicted improvement exceeds 0.035. Inputs are reflected together with both lateral actions during training. The exporter checks 308 output vectors against PyTorch.

| Controller | [Fresh starts](http://127.0.0.1:8765/studies.html?study=towlinenewstarts), 162 games | [Different pilots and settings](http://127.0.0.1:8765/studies.html?study=towlinenewactors), 108 games |
| --- | ---: | ---: |
| Keep | 63.58% | 66.20% |
| Screen | 67.28% | 62.96% |
| Flat | 69.75% | 68.52% |
| Mean | 61.73% | 66.67% |
| Attention | 62.35% | 64.81% |
| Memory | 66.05% | 62.96% |
| Towline | 62.96% | 66.67% |
| Direct | 62.35% | 63.89% |
| Clone | 63.58% | 65.74% |
| Towline at first choice only | 64.81% | 68.06% |
| Towline at second choice only | 61.73% | 65.74% |

**Flat had the highest observed score on both panels.** Its paired differences against Keep were +6.17 [0.00, 12.35] and +2.31 [−3.70, 8.33] percentage points. The two combined-model differences were −0.62 [−3.70, 2.47] and +0.46 [−3.70, 5.09]. The sample leaves a wide range of plausible effects for both models. Each row selected a path from the same 5,622 and 3,633 full simulations. Replaying alternate selectors adds no games to the dashboard. The tests separately execute full matches for both seats. They check the outcome, duration and number of changed commands.

The [timing sample](cost-small.json) contains 2,165 delivered frames against the three different Factory pilots. Median CPU cost was 40.0 µs per frame for the frozen Vortex pilot, 42.3 for Flat and 42.1 for Towline. The two decisions amortize inference over the full match. Construction is excluded.

### Reproducing the fit

Run with CPU PyTorch and NumPy available. The first command reads the archived training data. Only small, train, more and varied are eligible training partitions. The evaluation arms use check and shift for the larger comparison. No evaluation tree is used to fit a model.

```sh
mkdir -p runs/s7
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
node season7/towline/data.js prepare small
python3 -B season7/towline/train.py small
node season7/towline/fit.js export small
node season7/towline/score.js newstarts newactors
python3 -B season7/towline/test_train.py
node --test --test-concurrency=1 test/towline.test.js test/towline-fit.test.js
```
