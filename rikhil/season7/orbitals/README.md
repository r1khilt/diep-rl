# Orbitals

Orbitals predicts how an opponent will move after the next release. The decision starts with the exact Intercept command. At a recognized release it compares that command with 13 nearby aim directions, keeping Intercept's movement, fire decision, visible collision handling, defensive credit and tie preference. It falls back to the original command when the opponent is missing, during warmup or when timing is uncertain. The adapter runs through `createAgent` with `local.json`.

## Experiment

The network predicts a probability distribution over 17 transverse displacements relative to a coasting target. It uses the 36 quantized Intercept features and 20 more describing the frozen command, incoming pressure, observed cadence, motion and the previous 1st, 4th and 9th releases. Each past release contributes its executed offset and the subsequent change in the opponent's velocity. History resets on loss of the opponent. The policy reads camera observations and the frozen pilot's command. The correction model receives no scenario identifiers, rival names, seat, seed or simulator state.

A 56 → 64 → 32 → 51 tanh network computes a correction to Intercept's log probabilities plus bounded linear and quadratic coefficients in the proposed change of aim. The signed change is measured in transverse pixels divided by 64, clipped to ±1. Mirroring the inputs and reversing the proposed change reverses the 17 output probabilities. The two reflected passes run once per release. Each candidate then evaluates its own distribution. The JavaScript exporter check compares probabilities to PyTorch at −1, 0 and +1 before starting the comparison.

The two pilot rounds cover 128 new starts each, both seats, up to 640 ticks. Intercept, Current, SafeStill and Tidal each face each mode in every 16-start block. The modes are standard, physics, arena and open. Five blocks supply training data, one selects the epoch, one selects temperature and one measures forecast quality. Both seats of each start stay together. Cover, Duelist, Flow and Squall are excluded from these two rounds. Earlier controllers may have seen these rivals.

Round one runs Intercept. Round two runs the first fitted controller and refits from scratch on the union of training rows. Half of training starts in each round allow exploration. Each eligible release in those games has a 50% chance of a randomly chosen ±32 or ±64 pixel shift with an angle limit of 0.5 radians. All other starts are clean. Shards record the planned change, randomized assignment, executed change, context and matured label in 69 bytes. A label requires continuous visible tracking until the projected crossing, at most 48 ticks later. Lost tracks and ended games censor labels. The objective is supervised cross-entropy with a small penalty for large logit corrections. Neither contacts nor duel outcomes train the predictor.

## Forecasts

| Round | Labels | Training rows used | Fresh test rows | Prior NLL | Static NLL | Orbitals NLL | Prior overlap | Static overlap | Orbitals overlap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 34,262 | 21,059 | 4,626 | 2.528 | 2.362 | 2.354 | 46.71% | 56.01% | 57.16% |
| 2 | 34,336 | 43,092 | 4,563 | 2.429 | 2.378 | 2.358 | 53.01% | 53.78% | 54.59% |

Lower negative log likelihood (NLL) is better. Overlap scores the forecast at the logged action by choosing among 13 offsets against a geometric disk. It ignores blocking, longitudinal error and scatter. It cannot measure actual contact rates or establish causal responses. Each round uses different logged behavior and test games. On the second round, setting the action input to zero yields NLL 2.371 and 53.23% overlap.

The randomized check uses 96 fresh starts, both seats, under Intercept with randomized assignments throughout. Every matured perturbed label is scored against the assigned shift, the reversed request after clipping, and no shift. All three predictions use the same history. Reversing the request leaves the observed outcome fixed. Censoring still limits causal interpretation. Uncertainty uses 4,000 resamples of entire starts within mode and opponent.

In 192 randomized games, 12,814 of 14,439 assigned nonzero shifts yielded labels. Mean NLL was 2.296 for the actual assignment, 2.319 with a zero input and 2.345 with the reversed assignment. The paired gain over zero was 0.0223 nats per label (95% interval 0.0183 to 0.0264). Relative to the zero-input forecast, the observed binned displacement averaged 5.15 pixels opposite the assigned shift. The model predicted 5.04 pixels in that direction. Detectable responses need not improve match score.

## Duel comparison

Five actors play both seats of 80 starts up to 1,500 ticks. The balanced field covers eight rivals and four modes twice. The mirror subset combines the 16 field starts against Intercept or Current with 16 additional starts against those two. These subsets overlap. A win earns one point and a draw half. Static learns on the same pooled data, zeroing the extra 20 features and both response heads. NoAction evaluates the second-round network at zero for every candidate. RoundOne freezes the first conditioned fit. These controls distinguish a second pass, a fresh fit, action dependence and another collection round.

Intervals use 4,000 paired bootstrap samples of whole starts. The primary calculation fixes opponent and mode counts. Only two starts represent each field cell, so `confirmation.sensitivity` also reports intervals that allow opponent counts to vary within each mode. These are exploratory comparisons without multiple-testing correction.

| Controller | Field W/L/D | Field score | Mirror W/L/D | Mirror score |
| --- | ---: | ---: | ---: | ---: |
| Intercept | 90/13/25 | 80.08% | 33/14/17 | 64.84% |
| Static | 87/20/21 | 76.17% | 34/12/18 | 67.19% |
| NoAction | 94/12/22 | 82.03% | 40/9/15 | 74.22% |
| RoundOne | 87/14/27 | 78.52% | 31/11/22 | 65.63% |
| Orbitals | 100/12/16 | 84.38% | 38/12/14 | 70.31% |

Against Intercept directly, Orbitals recorded 11 wins, 8 losses and 13 draws. Against Current it recorded 27 wins, 4 losses and 1 draw. Relative to running Intercept on the identical schedule, Orbitals gained 4.30 percentage points on the field (95% paired interval −0.78 to +8.98) and 5.47 points on mirrors (−0.78 to +11.72). The pilot does not establish superiority. The zero-action control scored highest on mirrors. To reproduce it, load `local.json` and set `orbitals.blind` to `true`. Keep both policies in a larger prospective comparison.

When opponent counts vary within modes, the 95% intervals for the change versus Intercept widen to −1.95 to +9.77 points on the field and −1.56 to +12.50 points on mirrors. In 784,326 total comparison ticks, Orbitals changed 16,388 of its 39,182 eligible releases. A separate replay of 1,280 common Intercept camera frames over five measured rounds gave median controller CPU costs of 68.7 microseconds per frame for Orbitals and 53.7 for Intercept. Timings are machine dependent and exclude simulation and startup.

## Reproduction

Run from `rikhil/` with modern Node, NumPy and CPU PyTorch. The pilot saves intermediate data in the ignored `season7/orbitals/work/` directory. The final report checks the training configuration hashes, exported probabilities, paired schedule, unchanged trajectories, game totals, tick counts and regenerated statistics. It writes the second-round controller to `local.json` and compact evidence to `pilot.json`.

```sh
export S4_MAX_WORKERS=3
d=season7/orbitals/work
py=runs/s7/torch-env/bin/python
node season7/orbitals/pilot.js smoke
node season7/orbitals/pilot.js 1
"$py" -B season7/orbitals/fit.py "$d/fit1.json" "$d/config1.json" "$d/part1.json"
node season7/orbitals/pilot.js 2
"$py" -B season7/orbitals/fit.py "$d/fit2.json" "$d/config2.json" "$d/part2.json" --prior "$d/config1.json" "$d/part1.json"
node season7/orbitals/confirm.js
node season7/orbitals/audit.js
node season7/orbitals/cost.js
node season7/orbitals/report.js
node --test --test-concurrency=1 test/orbitals.test.js
```

## Dedalus recipe

Each full round allows 12,288 starts, both seats, up to 960 ticks. Split each round among machines in consecutive 512-start shards with offsets 0, 512, …, 11,776. Give each shard a distinct output name. Stage the same compact JSON input on every machine. A completed contiguous prefix starting at zero and divisible by 128 also works. Use the same number of starts for both rounds. The trainer verifies shard hashes, block assignments, seat order, completeness and label layout. Configure worker limits on the dedicated machines separately. Each example shard below shows just offset zero.

```sh
p=runs/s7
py=runs/s7/torch-env/bin/python
node season7/orbitals/config.js orbitals-wave1 full 1
node season7/orbitals/shard.js orbitals-s1-00000 "$p/orbitals-wave1-in.json" 0 512
# Gather all first-round shards before fitting.
"$py" -B season7/orbitals/fit.py "$p/orbitals-fit1.json" "$p/orbitals-wave1-in.json" "$p"/orbitals-s1-*.json --epochs 10 --batch 4096 --threads 2
node season7/orbitals/config.js orbitals-wave2 full 2 "$p/orbitals-fit1.json"
node season7/orbitals/shard.js orbitals-s2-00000 "$p/orbitals-wave2-in.json" 0 512
# Gather all second-round shards before fitting.
"$py" -B season7/orbitals/fit.py "$p/orbitals-fit2.json" "$p/orbitals-wave2-in.json" "$p"/orbitals-s2-*.json --epochs 10 --batch 4096 --threads 2 --prior "$p/orbitals-wave1-in.json" "$p"/orbitals-s1-*.json
node season7/orbitals/evaluate.js orbitals-check "$p/orbitals-wave2-in.json" "$p/orbitals-fit1.json" "$p/orbitals-fit2.json" 1278500000 16 16 1500
node season7/orbitals/evaluate.js orbitals-check "$p/orbitals-check-in.json"
node season7/orbitals/report.js orbitals-summary "$p/orbitals-wave2-in.json" "$p/orbitals-fit1.json" "$p/orbitals-fit2.json" "$p/orbitals-check.json"
```

The proposed comparison covers 640 starts and 6,400 duels. The full recipe is separate from the local evidence.
