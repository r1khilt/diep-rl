# Current

Current learns continuous corrections to frozen Tidal in simulated level-45 Spread Shot duels. It uses the existing fan recognizer. Until tick 80, outside recognition, or after a detected camera gap, it runs Tidal unchanged. It leaves firing decisions to Tidal. The correction network reads line-of-sight geometry, signed motion, visible projectile lanes and Tidal's proposed movement. Health enters the training reward only.

A 120-parameter recurrent network processes the original and sign-reflected feature histories with tied weights. Four leaky units have different response times. Averaging the two outputs gives radial motion and fan width. Differencing gives lateral motion and aim offset. This parity is exact in feature space. The base pilot and digital movement can still break physical symmetry. Movement uses bounded error feedback to approximate fractional thrust with nine key combinations. Zero readout is the exact original command.

## Training

Each generation samples signed Walsh directions and scores both parameter signs on identical starts in both seats. Each direction sees one Helm or Tidal start and a second opponent. These anchors are one closely related family. The second draw mixes uniform sampling with emphasis on lower recent scores against Cover, Duelist, Shift, Sparrow and Echo. Once archived snapshots exist, 18% of second draws use a past self instead.

Adam ascends win minus loss plus a remaining-health-fraction advantage. Its coefficient falls from 0.75 to zero by 75% of the generation or time budget. Training games stop at 960 ticks for full jobs. Selection compares four generation snapshots, an exponential moving average and zero readout over 72 fresh paired starts at 1,200 ticks. The top learned score wins, breaking ties by fewer losses then earlier listed snapshot. A win scores 1 and a draw 0.5. The no-op is a benchmark. Selection alone never promotes a model.

## Reproduction

Run from `rikhil/` on Node 26.5.0 with the project simulator installed.

```sh
node --test --test-concurrency=1 test/current.test.js
node season7/current/config.js current-smoke 1010000000 smoke balanced
S4_MAX_WORKERS=3 node season7/current/train.js current-smoke runs/s7/current-smoke-in.json
node season7/current/config.js current-pilot 1010020000 pilot balanced
S4_MAX_WORKERS=3 node season7/current/train.js current-pilot runs/s7/current-pilot-in.json
node season7/current/evaluate.js current-confirm runs/s7/current-pilot-in.json runs/s7/current-pilot.json 1019000000 1
S4_MAX_WORKERS=3 node season7/current/evaluate.js current-confirm runs/s7/current-confirm-in.json
node season7/current/report.js runs/s7/current-pilot-in.json runs/s7/current-pilot.json runs/s7/current-confirm.json local
```

The smoke job runs 48 training and 16 selection games after deduplicating snapshots. Pilot training runs eight generations at 640 ticks with six directions and selection runs at 1,000 ticks. The last command verifies each saved update, opponent counts, chosen weights and paired outcomes before writing `local.json` and `pilot.json`. The report retains all confirmation returns in schedule order, first seat then second.

For dedicated Linux workers, prepare an input once on the coordinator. Each generated JSON embeds the policies, so workers only need the designated input and simulator code. For example,

```sh
node season7/current/config.js current-balanced 1010100000 full balanced
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/current/train.js current-balanced runs/s7/current-balanced-in.json
node season7/current/report.js runs/s7/current-balanced-in.json runs/s7/current-balanced.json
node season7/current/evaluate.js current-balanced-check runs/s7/current-balanced-in.json runs/s7/current-balanced.json 1019100000 16
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/current/evaluate.js current-balanced-check runs/s7/current-balanced-check-in.json
node season7/current/report.js runs/s7/current-balanced-in.json runs/s7/current-balanced.json runs/s7/current-balanced-check.json current-balanced-summary
```

| Variant | Training seed | Correction |
| --- | ---: | --- |
| balanced | 1010100000 | All outputs |
| drive | 1010200000 | Movement only |
| aim | 1010300000 | Aim only |
| quiet | 1010400000 | Smaller bounds |
| short | 1010500000 | Memory disabled |
| reach | 1010600000 | Larger bounds |

Each full job runs at most 192 generations × 28 directions × 8 games = 43,008 training games, plus 864 selection games. The trainer checkpoints atomically every generation. It stops starting generations near 3,200 seconds or a shorter positive `S7_SECONDS`. Allow extra time for selection and retrieval. Wall time affects the schedule on full jobs. Exact gradient replay uses the recorded learning rate, perturbation size and paired return differences. Check `phase` for `done` before using the selected model. A `runs/s7/STOP` file aborts at the next batch boundary.

## Confirmation

Use fresh blocks starting from 1019100000 for full jobs. Each repetition takes 32 unique seeds across eight opponents and four modes, including standard, arena, open and perturbed physics. Keep a common confirmation schedule for direct comparisons. The example uses 512 starts and both seats at 1,500 ticks. Four policies cost 4,096 games. The short variant omits the redundant memory ablation.

The evaluator checks that every no-op and inactive game matches Tidal in result, duration, remaining health and damage. Reports separate Helm/Tidal, Cover/Duelist and four rivals excluded from this trainer's learning and selection, namely Breach, Shadow, Flow and Contrast. Paired 95% intervals use 4,000 resamples of starts within modes, keeping both seats together. They describe this simulated opponent mix. A single repetition has very few independent starts per group and serves as a pipeline check.

## Local pilot

The eight-generation pilot completed 384 training and 96 selection games. Opposite perturbations changed the terminal result on 37 of 192 paired comparisons. Epoch 4 tied the no-op on selection points and had fewer losses. The following comparison used another 256 games on 32 fresh starts.

| Controller | W / L / D | Points | Helm and Tidal | Cover and Duelist | Four excluded rivals |
| --- | --- | ---: | ---: | ---: | ---: |
| Frozen Tidal | 19 / 18 / 27 | 50.78% | 50.00% | 46.88% | 53.13% |
| Zero readout | 19 / 18 / 27 | 50.78% | 50.00% | 46.88% | 53.13% |
| Current | 27 / 17 / 20 | 57.81% | 43.75% | 50.00% | 68.75% |
| Current without memory | 22 / 12 / 30 | 57.81% | 56.25% | 40.63% | 67.19% |

Current's paired gain over Tidal was 7.03 percentage points with a 95% interval from −3.91 to +17.97. The Helm/Tidal subset included only eight starts and declined by 6.25 points. Turning memory off tied the overall score with fewer wins and fewer losses. Current changed aim on 49,300 frames and movement on 2,180 of its 73,659 frames. These results leave the mirror weakness unresolved. The saved pilot is an experimental challenger.
