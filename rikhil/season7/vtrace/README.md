# V-trace for Spread Shot

This experiment targets Bolt and other Spread Shot controllers in the offline duel simulator. It tests whether a controller can find opportunities to make progress while keeping the frozen Striker pilot available for defense. The pilot controls movement and aim on every frame without a recent visible fan of small round projectiles. A recent drone, large projectile or square enemy body also disables learned intervention.

The new controller uses two 32-unit hidden layers, a value head and two policy heads. It chooses one of seven movement commands and one of six aiming strategies at intervals of at least 32 ticks while the gate is open. The 42 combinations include leaving either or both controls with Striker. Aggressive movements retain part of the frozen controller's suggested dodge. The targeting options vary the lead time and angle of each staggered shot.

The 48 inputs include visible attack and defense strengths in three lanes between the players. Each lane splits the projectiles approaching the target from those still far away. The other features include estimated relative velocity, distances to boundaries, prior commands, own health and the timing of friendly volleys. All controller inputs come from the rounded delivered camera, the player's own equipment and the public arena size.

## Learning

Each game contributes complete sequences of decisions. The behavior policy samples both heads, and the record stores their joint log probability. Training combines the fresh sequences with two sampled older games per fresh game from a rolling buffer of 20 batches. Before each update the trainer computes current policy probabilities and state values for the entire sequence.

For each option, the evaluator rewards the change in normalized health balance and the terminal result. A timeout costs 0.025 during training. Future rewards are discounted by elapsed simulation ticks, including gaps in visibility. V-trace clips the ratio of current to behavior probability, corrects multi-step value targets backwards in time and uses the corrected next value for the policy gradient. A single minibatch update treats the corrected targets as constants. Replayed sequences get new targets at each use.

The simulator supplies hidden health and results to the evaluator only. Deployed policies choose the most probable commands deterministically and carry no exploration seed. The learned controller can fail against unfamiliar styles and the offline dynamics may differ from other environments.

## Run locally

From `rikhil/` with the simulator dependencies installed, run the unit tests, train a short policy and compare it against the fixed controls.

```sh
node --test test/vtrace.test.js
node season7/vtrace/config.js vtrace-pilot plate 455200000 pilot
S4_MAX_WORKERS=3 node season7/vtrace/train.js vtrace-pilot runs/s7/vtrace-pilot-in.json
S4_MAX_WORKERS=3 node season7/vtrace/evaluate.js vtrace-eval runs/s7/vtrace-pilot.json runs/s7/vtrace-pilot-in.json 452000000 4 1200 Bolt,Breach,Student,Fort Bolt,core,focus,model,a21
```

The config arguments are output stem, profile, seed and scale. The movement and aim profiles are `bolt`, `lake`, `plate`, `runner` and `heavy`. Plate transfers one point of Bolt's maximum health to body damage. All builds keep Spread Shot and the same legal 33 stat points for the entire game. The scales are `smoke` (3 iterations), `pilot` (28), `small` (180) and `full` (750).

The trainer writes `runs/s7/<name>.json`. The `usage` field counts actual simulations and ticks. The `collected` field counts fresh decisions. The `samples` field also includes decisions from replay. The `archive` contains periodic proposals. The `model` field holds the accepted checkpoint or the original controller if none passed validation. The `current` field always holds the latest neural controller. Validation compares the candidate with the incumbent over the same two-seat schedule. Remaining normalized health adds a small ranking bonus. The final evaluation uses one point per win and half a point per draw with no health adjustment.

The evaluation arguments after the config file are the first held-out seed, repetitions, tick limit, opponent names, method names and optionally a comma-separated list of conditions. Each opponent and mode gets its own fresh starts, with both seats played on each start. The evaluator rejects overlap with the run's training and validation range. Paired bootstrap intervals resample complete starts within each condition. Equal policies run only once and appear in `aliases`.

* `Bolt` uses Sieve with the Factory response enabled.
* `core` uses the trained player's exact stats and frozen Striker profile.
* `focus` is fixed action 7, combining the frozen movement with precisely stacked volleys.
* `a21` fixes movement to the frozen controller and uses a shorter lead with a wider angle correction.
* `model` uses the selected controller. Use `current` for the final iterate or `r0` for the first proposal.

## Larger CPU run

The full configuration schedules 72,000 training games and 6,000 validation games. Each generation increases the tick limit during the first half of training. An optional `seconds` field ends training after the current iteration and a final checkpoint comparison. Use the assigned worker count on the host. The trainer needs its generated config and normal simulator files. Include `season7/student/local.json` when evaluating against Student.

```sh
node season7/vtrace/config.js vtrace-plate plate 405000000 full
S4_MAX_WORKERS=8 node season7/vtrace/train.js vtrace-plate runs/s7/vtrace-plate-in.json
S4_MAX_WORKERS=8 node season7/vtrace/evaluate.js vtrace-plate-test runs/s7/vtrace-plate.json runs/s7/vtrace-plate-in.json 451000000 8 1500 Bolt,Breach,Student,Fort,Prism Bolt,core,focus,model,current
```

## Optional replay ablation

To isolate the effect of adding replay to each rollout batch, generate two configs with the same training seed and append `fresh` or `replay` to the usual arguments. Both disable self-play and separate the randomness used for schedules from the randomness used for the updates. This keeps training starts, opponent identities, modes, exploration random streams and validation opponents aligned. The replay condition spends more optimization steps per simulator game. This comparison holds the simulator budget fixed.

```sh
node season7/vtrace/config.js vtrace-fresh plate 415000000 pilot fresh
node season7/vtrace/config.js vtrace-reuse plate 415000000 pilot replay
```

Train each config with the usual command. Evaluate both at the same new seed with the same method list. Use `current` to compare the final networks separately from checkpoint selection.

## Local pilot results

The 28-iteration pilot used 616 training games and 128 validation games. It collected 7,540 fresh decisions and used 20,737 samples after replay. Validation accepted iteration 14 and retained it over iteration 28. The accepted model is saved as `local.json`.

The first fresh comparison used 80 starts in both seats across five modes at a 1,200-tick cap. The learned model kept the frozen movement on every decision. It chose the short-lead Cross aim 4,095 times and pure stacking 82 times. A subsequent fixed Cross comparison used the same starts. This additional comparison was motivated by the action distribution.

| Controller | Wins | Losses | Draws | Points | Paired difference from Bolt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bolt | 18 | 21 | 121 | 49.06% | — |
| Plate with frozen Striker | 18 | 23 | 119 | 48.44% | −0.63 pp |
| Plate with fixed stacking | 23 | 27 | 110 | 48.75% | −0.31 pp |
| V-trace | 43 | 9 | 108 | 60.63% | +11.56 pp |
| Fixed Cross | 47 | 10 | 103 | 61.56% | +12.50 pp |

The paired 95% interval for V-trace versus Bolt was +5.94 to +17.19 percentage points. Fixed Cross exceeded V-trace by 0.94 percentage points with an interval of −1.88 to +3.44. These data support the aiming tactic. The value of learning when to switch remains uncertain.

`cross.json` stores the fixed version on Plate stats. The selected action keeps Striker movement, uses 35% of estimated travel time in its lead term, compensates for camera drift and uses 108% of the nominal rotation for each staggered barrel. Its behavior outside the fan gate is unchanged from the frozen controller.

### Independent confirmation

The following command reuses the frozen choices on a fresh schedule with a 1,500-tick cap. It also adds Prism to the previous four opponents.

```sh
S4_MAX_WORKERS=3 node season7/vtrace/evaluate.js vtrace-confirm runs/s7/vtrace-pilot.json runs/s7/vtrace-pilot-in.json 453000000 8 1500 Bolt,Breach,Student,Fort,Prism Bolt,model,a21
```

The confirmation played 1,200 games (1,474,732 ticks). Both versions improved on Bolt. Most games still ended in draws. The one-point gap between the fixed and learned versions remained uncertain, with a paired 95% interval of −0.63 to +2.75 percentage points for Cross minus V-trace.

| Controller | Wins | Losses | Draws | Points | Paired difference from Bolt, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bolt | 71 | 66 | 263 | 50.63% | — |
| V-trace | 156 | 35 | 209 | 65.13% | +14.50 pp [+10.75, +18.38] |
| Fixed Cross | 161 | 32 | 207 | 66.13% | +15.50 pp [+11.63, +19.38] |

Against Bolt directly, V-trace went 28/9/43 and Cross went 28/7/45 in wins/losses/draws. V-trace chose Cross aim in 11,665 of 11,954 decisions and kept frozen movement in all of them. The results support Cross as the simpler of these two choices for this particular Spread Shot field. Other classes and the effect of replay require separate comparisons. The bootstrap intervals describe uncertainty across starts for fixed trained controllers.

The compact `confirmation.json` stores the pilot validation decisions, counts and held-out results. Its `results` entries are arrays of match outcomes ordered by repetition, opponent, mode and seat as in `evaluate.js`. The start seed advances once per pair. An outcome of 1 means a win, −1 a loss and 0 a draw.

### Fine-tuning the aiming tactic

The optional `cross` profile retains the Plate build and Striker movement. It allocates the two policy heads to seven barrel rotation multipliers (0.96 through 1.20) and six lead multipliers (−0.10 through 0.95). The first option on each axis gives the original Cross action. The validation incumbent is fixed Cross. The `crossbolt` profile performs the same search on Bolt stats. Compare the learned network to the fixed action with `a21`. Evaluation reports rotation and lead histograms for the fine-tuning network.

```sh
node season7/vtrace/config.js vtrace-crossfit cross 416000000 full
S4_MAX_WORKERS=8 node season7/vtrace/train.js vtrace-crossfit runs/s7/vtrace-crossfit-in.json
S4_MAX_WORKERS=8 node season7/vtrace/evaluate.js vtrace-crossfit-test runs/s7/vtrace-crossfit.json runs/s7/vtrace-crossfit-in.json 454000000 8 1500 Bolt,Breach,Student,Fort,Prism Bolt,a21,model,current
```
