# Oracle

Oracle is a level-45 Overlord controller for the offline duel simulator. It keeps a frozen pilot running every frame. At each decision it can retain that pilot's commands, change the drone target, or change movement. The training code compares three ways to choose these interventions. A model contains one fixed legal build for the entire game.

## Reproduce a run

Run the following from `rikhil/` after the usual simulator setup. The `public` recipe needs only the checked-in models and source files. The output directory is created automatically.

```sh
node --test test/oracle.test.js
node season7/oracle/config.js oracle-public snow 460000000 full q public
S4_MAX_WORKERS=4 node season7/oracle/train.js oracle-public runs/s7/oracle-public-in.json
S4_MAX_WORKERS=4 node season7/oracle/evaluate.js oracle-public-test runs/s7/oracle-public.json runs/s7/oracle-public-in.json 480000000 12 1500
```

The arguments to `config.js` are run name, pilot, start seed, scale, learner and roster. The public pilot can be `snow`, `talon` or `pioneer`. Use `smoke` for an integration check, `pilot` for a single short round, `small` for two 900-start rounds, `full` for four 5,600-start rounds, or `large` for five 9,000-start rounds. Every round also runs multiple alternatives per sampled decision and a separate two-seat validation schedule. The exact game count depends on how many decisions the controllers survive to make. The `paired` learner runs only the first method below.

The optional `internal` roster reproduces the earlier selection league when `runs/s7/{allstars,duofit-in,mix-in}.json` are available. For example, `node season7/oracle/config.js oracle-q S11 430000000 full q internal` uses the Snow build and the original larger league. Keep the generated input when comparing exact data distributions. The public recipe uses a smaller roster.

## Training

One replay group starts with a randomly scheduled decision on an ordinary rollout. The trainer reruns the same opponent, mode, seed and seat from the start, forcing one alternative option at that decision only. The previous commands and delivered frames are deterministic. The trainer checks equality of the decision time and all 40 observation features across the matched branches. The original pilot action is always measured. Every option can regain control at the next decision according to the currently deployed network.

* **Paired regression** estimates each alternative's change in terminal result and health balance relative to letting the pilot act at that decision. Each of three small networks fits only the measured alternatives.
* **Fitted Double Q** uses two critics, each with a default-action value and eight advantages relative to it. The first sweep fits discounted observed returns. In subsequent sweeps a frozen critic chooses the next action and the other estimates its value. Targets mix 68% of this temporal-difference update with 32% of the sampled return. The discount accounts for elapsed game ticks. Terminal branches have no bootstrap term. Each critic omits a random subset of states to reduce correlation.
* **Distillation** converts each critic's final counterfactual targets to probabilities over the actions actually tried. A single network learns their mean distribution with masked cross-entropy. The student imitates these branch preferences, which can still be noisy.

These methods share matched rollouts and validation schedules. Their targets and losses differ, so a score difference cannot isolate the effect of bootstrapping alone. The learner sees true health and results only when computing rewards. Deployment uses the rounded visible camera, its short history, the equipped build and public arena dimensions. It has no opponent build, hidden health, seed or simulator handle.

## Reading the output

`runs/s7/<name>.json` contains game and tick totals in `usage`, selections in `history`, the accepted policy in `model`, and one learned proposal per completed round in `archive`. A run can retain the original pilot. With `q`, `comparison` also holds the unmodified pilot and the last round's best validation margin for each learner. Each model works directly with `createAgent`.

The last three arguments to `evaluate.js` are the first held-out seed, starts per opponent per distinct mode and the tick limit. The script checks for overlap with the run's training and validation range. Each start is played in both seats. Scores award one point for a win and half for a draw. The output records games, counts of options selected, games with at least one override, opponent and mode summaries, and paired differences with 95% bootstrap intervals resampling whole starts within each mode. Report these fresh comparisons separately from validation. The simulator and this fixed opponent pool limit what the results imply for other environments.

## Local checks

These checks used five modes with both seats, fresh start seeds and a 1,100-tick evaluation limit. The two experiments used different opponents and training budgets. Compare methods within each experiment.

### Public pilot

The one-round `pilot` run used Snow, 320 training starts and 3,300 games including replay branches and validation. Each method was evaluated on 120 new starts. The small run did not improve on Snow. The distilled policy stayed closest to the original score while intervening in 109 of 240 games.

| Controller | Wins | Losses | Draws | Points | Difference from Snow, 95% paired interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Snow | 173 | 47 | 20 | 76.25% | — |
| Paired regression | 162 | 57 | 21 | 71.88% | −4.38 pp [−8.54, −0.63] |
| Double Q | 162 | 67 | 11 | 69.79% | −6.46 pp [−11.25, −1.67] |
| Distilled student | 176 | 56 | 8 | 75.00% | −1.25 pp [−4.58, +2.08] |

```sh
node season7/oracle/config.js oracle-mini snow 497000000 pilot q public
S4_MAX_WORKERS=4 node season7/oracle/train.js oracle-mini runs/s7/oracle-mini-in.json
S4_MAX_WORKERS=4 node season7/oracle/evaluate.js oracle-mini-test runs/s7/oracle-mini.json runs/s7/oracle-mini-in.json 491000000 2 1100
```

### Internal league

A two-round run used 1,800 training starts and 16,856 games including replay branches and validation. On the first 130 fresh starts, the last paired model scored 72.12% against Snow's 66.15%. Its 95% paired interval for the difference was 0.00 to +11.73 percentage points. This motivated a separate check on 650 more starts with the same model and evaluation rules.

The second check found a smaller gain of **2.92 percentage points** with a 95% paired bootstrap interval of +0.12 to +5.77. The interval is for this fixed league and one trained network. It does not measure variation across independent training runs.

| Controller | Wins | Losses | Draws | Points | Timeouts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Snow | 839 | 365 | 96 | 68.23% | 95 |
| Paired regression | 895 | 345 | 60 | 71.15% | 58 |

The network selected an override in 1,274 of 1,300 games. Retreat was its most common intervention, chosen 1,744 times. The score rose in all five modes, with the largest observed change in open arenas (62.50% to 68.85%). The Striker matchup remained poor at 11% across 50 games. The internal roster includes two entries each for Bow and Prism, giving both extra weight.

```sh
node season7/oracle/config.js oracle-local S11 498000000 small paired internal
S4_MAX_WORKERS=4 node season7/oracle/train.js oracle-local runs/s7/oracle-local-in.json
S4_MAX_WORKERS=4 node season7/oracle/evaluate.js oracle-local-test runs/s7/oracle-local.json runs/s7/oracle-local-in.json 490000000 1 1100
S4_MAX_WORKERS=4 node season7/oracle/evaluate.js oracle-local-recheck runs/s7/oracle-local.json runs/s7/oracle-local-in.json 492000000 5 1100
```

## Six larger league runs

Each method played 2,080 games on 1,040 fresh paired starts across five
conditions and 26 opponent slots. This development roster repeats Prism
and Bow and is shared with training. The paired comparison within each
run holds opponents and starts fixed. The first three runs use a
different evaluation block from the last three.

| Run | Pilot | Training simulations | Base | Last paired | Double Q | Imitation | Validation choice |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| a | S11 | 198,008 | 69.23% | 72.86% | — | — | 76.95% |
| b, interrupted | Talon | 367,270 | 65.89% | 69.28% | — | — | 69.28% |
| c | S00o | 200,608 | 68.97% | 70.50% | — | — | 75.24% |
| q | S11 | 222,532 | 69.06% | 72.36% | 69.69% | 70.34% | 72.36% |
| qt | Talon | 275,140 | 66.20% | 70.58% | 69.64% | 68.80% | 69.64% |
| qc | S00o | 220,624 | 67.79% | 71.75% | 72.43% | 71.06% | 71.42% |

The six runs count 1,484,182 simulated games including replay branches
and internal validation. The [evaluation record](league.json) counts
43,680 additional games. Run b reached its time limit after two complete
rounds and 8,320 of the 9,000 samples scheduled for round three. Only
the last complete model was evaluated. The simulation count includes
the partial round. A full rerun can train a different model.

The deployed [Maple](../../models/maple.json) is the validation selection
from run a. Its advantage over its own pilot was 7.72 percentage points
[5.75, 9.78]. In the three matched comparisons of Double Q with paired
regression, the differences were −2.67 points [−4.66, −0.75], −0.94
[−2.64, +0.77] and +0.67 [−1.11, +2.48]. Only the first interval
excluded zero, favoring paired regression. These are 95% paired bootstrap
intervals over starts. Each fit used a single training seed.

Run `node season7/oracle/league.js prepare` from `rikhil/` to generate
the six recipes and print the exact training and evaluation commands.
Run `node season7/oracle/league.js report` after the evaluations. The
report verifies the actual recipes, seed ranges, schedules and totals.
