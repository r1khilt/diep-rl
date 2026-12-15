# Student

Student is a contextual bandit over two frozen Spread Shot policies. One
expert plays Bolt, the Factory-aware Sieve profile. The second pushes
forward with a tighter firing pattern. Each option combines one expert's
movement and one expert's aim. Both controllers stay current on every
frame, and the player keeps the same 33 stat points throughout the match.

The gate looks for three visible small round enemy projectiles and a
visible opponent. Triangles, boxes and large projectiles disable selection.
The fallback is Bolt. The inputs are rounded camera measurements, own
health, public map size and short-term tracking estimates. Neither expert
uses the opponent's class, health, actor name, match seed or internal state.

During training the policy samples a combination every 80 ticks of
eligible play. The first round samples uniformly. Later rounds mix the
current policy with 55% uniform exploration. The evaluator labels each
choice with the change in normalized health advantage, some credit for
the next interval, and a terminal bonus near a win or loss. Only training
records contain the lottery draws or rewards.

Twenty randomized trees estimate expected returns using inverse
probability weights. Each tree uses different whole games for finding
splits and estimating returns at the leaves. Sparse leaf estimates shrink
toward their parent. The learned selector averages returns across trees.
This estimates local value under the exploration policy. A full match
evaluation against the fixed alternatives measures actual playing strength.

## Reproduction

Run from `rikhil/`.

```sh
node --test test/student.test.js
S4_MAX_WORKERS=3 node season7/student/train.js student-local 309200000 144 1 - 800 120
S4_MAX_WORKERS=3 node season7/student/evaluate.js student-eval runs/s7/student-local.json 309600000 2 standard,arena - 1500
node season7/student/measure.js runs/s7/student-eval.json
```

The training arguments are output stem, seed, games per round, rounds,
optional source file, tick limit and soft runtime in seconds. The learner
checks for a stop between batches of 128 matches. Each checkpoint's
`model` field is directly loadable by `createAgent` after fitting. Inference
uses the saved experts and trees with no additional model files.

The evaluation arguments are output stem, checkpoint, start seed, starts
per mode, comma-separated modes, optional roster, tick cap and optional
fixed-arm indices. The default fixed arms are defend, push, push with
defensive aim and defend with focused aim in that order. It runs the same
starts in both seats against each opponent. The measurement utility groups
paired differences by start seed to account for repeated opponents and
seats. It accepts a second argument listing non-Spread opponents separated
by commas for separate reporting.

The built-in roster is Prism, Sparrow, Sieve and Lake. Optional JSON
`players` and `bench` maps add or replace Spread Shot opponents. An
optional `general` map adds evaluation-only policies. A training source
may also specify a Striker policy in `base`, a Striker settings patch in
`attack` and an option period in `stride`.

## Scaling

On a dedicated host, set the worker count to the allocated capacity.
The example uses 16 workers and up to 16,384 games. The evaluator refuses
training seeds from the same checkpoint.

```sh
S4_MAX_WORKERS=16 S4_DEDICATED=1 node season7/student/train.js student-scale 360000000 4096 4 - 1100 2700
S4_MAX_WORKERS=16 S4_DEDICATED=1 node season7/student/evaluate.js student-check runs/s7/student-scale.json 361000000 12 standard,arena,physics,lag,open - 1500
node season7/student/measure.js runs/s7/student-check.json
```

## Local result

`local.json` is the fitted policy from 144 games and 1,195 trial decisions.
On the first four distinct starts, Student scored 6 wins, 2 losses and
24 draws. The strongest fixed combination on this screen used defensive
movement and focused aim, scoring 3 wins, 2 losses and 27 draws.

A second comparison used nine fresh starts shared across opponents. To
repeat it with the original optional league, run the commands below.
Without the local league, omit the path after `general.js` for a substitute
non-Spread field using the built-in Factory and tracked Pioneer.

```sh
node season7/student/general.js runs/s7/elite-in.json
S4_MAX_WORKERS=3 node season7/student/evaluate.js student-followup runs/s7/student-local.json 309620000 3 standard,arena,open runs/s7/student-general.json 1500 0,3
node season7/student/measure.js runs/s7/student-followup.json Bastion,Talon,Orbit,Tempo
```

| Policy | Spread wins | Losses | Draws | Points per game |
| --- | ---: | ---: | ---: | ---: |
| Student | 8 | 4 | 60 | 0.528 |
| Bolt | 5 | 7 | 60 | 0.486 |
| Defensive movement and focused aim | 3 | 1 | 68 | 0.514 |

The gain over Bolt was 4.17 percentage points with a paired standard
error of 3.29 points. The gain over the fixed mixture was 1.39 points
with a standard error of 2.50 points. The sample is too small to establish
a reliable improvement. Across the other four opponents, all three had
45 wins, 9 losses and 18 draws. Final health, duration and outcome matched
in every one of those 72 games.
