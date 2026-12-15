# Helix movement interventions

## Question

Can Solstice improve Spread Shot mirror results by committing to eight
ticks of motion when a nearby opponent's fan is visible? The [diagnostic
probe](probe.json) against Intercept and Facets yielded 17 wins, 31 draws
and 16 losses at 1,500 ticks. The nearest visible rival stayed at least
250 camera units away in all 64 games. That suggested testing short
interventions in spacing and defense. The observation alone gives no
evidence that closing the gap is advantageous.

## Action and critic

The frozen Solstice controller advances on every fresh frame. Helix leaves
aim and fire untouched. Its [own tracker](sense.js) matches circles by
color and size in camera-corrected coordinates. A recent central circle
and a separated pair of smaller circles near the opposing body are both
required. It permanently abstains after any missed frame. For each of nine
directions it estimates the path of an eight-tick acceleration followed
by drag. The tracker scores visible incoming circles over 25 ticks. This
approximation ignores future emissions and possible cancellations.

Each training example plays four trajectories from the same starting seed,
seat, opponent and condition. The alternatives are unchanged Solstice,
a low-exposure move with a braking preference, a step inward and a step
outward. Each edited branch commits to one discrete direction for eight
ticks. The original pilot resumes afterwards. The intervention starts at
the first eligible image in a 40-tick window. Its threshold varies from
24 to 112. A recorded decision requires identical tick, candidate moves
and all 33 features across trajectories. The collector also checks a common
health difference at the threshold and exact outcome equality when all
commands remained unchanged.

The label is a paired change in own minus rival health. Weight the readings
32 and 64 ticks after the threshold at 40% each, then the last reading at
20%. Add 30 times the change in terminal result. An elimination substitutes
the last balance for later readings. Early measurements can precede late
interventions. Equal prefixes then cancel. The training horizon is 196
ticks. Audit health is used for labeling only. During play the controller
sees the delivered image, its own pilot command and public map size.

A [shared ridge critic](critic.js) takes candidate features in the opponent
coordinate frame, state features and interactions. Products of transverse
components preserve reflection symmetry. Fit to clipped advantages, using
penalty 90 and a separately regularized intercept. The placebo shuffles
the complete vector of three advantages across examples before fitting.
Each six-start block covers both training opponents and three conditions.
One block out of five is reserved for short-horizon diagnostics. Keep both
seats together. In actual games the model decides again after 32 ticks,
using a fixed threshold of one predicted health point to override Solstice.
Repeated decisions may cause distribution shift. Judge strength by full
games on new starts.

## Local pilot

A 96-game [smoke check](smoke.json) used a stricter visual gate
(75-unit launch radius and a 690-unit distance cap). It is excluded from
training. The final gate uses 88 and 790 units, respectively. The
[1,152-game pilot](pilot.json) yielded 212 eligible decision points.
Of those, 164 entered [fitting](fit-pilot.json) and 48 were withheld.
The estimated shaped advantage over following Solstice was +1.25
(95% interval −0.88 to +3.52). Always choosing the first movement option
gave +2.05 (+0.41 to +3.78). Always stepping inward lost 5.32 points.
Intervals use 4,000 paired resamples of complete starts within condition
and opponent. Missing decisions stay absent.

In [full games](dev-pilot.json) the pilot scored 44.38% versus Solstice
at 50.63%, shuffled labels at 48.13% and the fixed first option at 44.38%.
Each controller faced 40 fresh starts and both seats. The paired change
against Solstice was −6.25 percentage points (−13.13 to +0.63). The pilot
recovered three wins and eight draws from 17 Solstice losses, but also
converted 18 Solstice wins into four wins, ten draws and four losses.
This motivated a follow-up restriction that permits interventions only when
the visible health fraction is below 35% or 52%. Low health is scarce
in the short rollouts, so this also tests extrapolation.

On the [health-restricted panel](rescue-pilot.json), the 35% trigger with
16-tick spacing scored 54.17%, compared with 50.52% for Solstice, 53.13%
for the 52% trigger with 24-tick spacing and 51.04% for always stepping
outward below 35%. The paired gain over Solstice was +3.65 points
(−2.08 to +9.38). Threshold and spacing both changed. The comparison
cannot isolate either effect. The [Flank control](off-pilot.json) used
Streamliner, a separate nonmirror opponent. Both controllers won all 32
games on identical ticks. No intervention was triggered.

The follow-up policy now freezes the 35% trigger and 16-tick spacing.
The threshold uses only the player's own health fraction, rounded to
1% by the offline simulator's [camera](../../sim/episode.js). The first
eligible decision is at tick 24 or later. The gate is checked on entry.
A committed action runs its full eight ticks even if health recovers.
The [repeat](repeat-pilot.json) on 80 fresh starts against the two
development rivals failed to replicate the gain. Helix scored 48.75%,
Solstice 49.38% and shuffled labels 48.13%. The paired difference
versus Solstice was −0.63 points (−4.38 to +3.44). Keep Solstice.
All local work through this repeat totaled 2,560 games and 1,785,498
ticks, including the smoke check.

## Larger fit and withheld opponents

The [cloud shard](cloud.json) contains 18,432 simulations, 3,612,669
ticks and four paired outcomes for each of 4,608 seat-specific starts.
The [larger critic](fit-cloud.json) used 2,654 eligible decisions for
fitting and 682 for diagnostics. The mean shaped advantage on the latter
was +0.18 (95% interval −0.23 to +0.58), versus +0.14 (−0.41 to +0.65)
with shuffled labels. Stepping inward on every occasion lost 3.06
(−3.99 to −2.23). This provides stronger evidence against unconditional
closing than for any of the positive predictions.

The [withheld test](test-cloud.json) used the previously selected 35%
health gate, 16-tick decision spacing, both seats of 96 fresh starts and
a 1,500-tick limit. Both opponents were absent from Helix fitting and
selection. Solstice itself shares code with these opponents. The test
added 576 games and 642,928 ticks. It is separate from the cloud shard.

| Actor | Wins / draws / losses | Score | Helix gain in points (95% interval) |
| --- | ---: | ---: | ---: |
| Solstice | 79 / 62 / 51 | 57.29% | +2.08 (−1.82 to +5.99) |
| Shuffled labels | 79 / 65 / 48 | 58.07% | +1.30 (−2.34 to +4.95) |
| Helix | 83 / 62 / 47 | 59.38% | Reference |

The entire net gain came from Breakwater (68.23% versus 64.06%).
Orbitals scored an identical 50.52% for each of Solstice and Helix.
The critic intervened in 75 of 1,578 eligible windows, changing 378
commands. Uncertainty still includes no benefit against either reference.
Do not promote this checkpoint on these results. Across pilot, larger
fit and held-out matches, the total is 21,568 games and 6,041,095 ticks.

## Reproduce from rikhil/

```sh
export S4_MAX_WORKERS=1
node season7/helixmove/diagnose.js
node season7/helixmove/config.js
node season7/helixmove/shard.js helixmove-pilot runs/s7/helixmove-pilot-in.json
node season7/helixmove/fit.js pilot
node season7/helixmove/validate.js dev pilot
node season7/helixmove/validate.js rescue pilot
node season7/helixmove/validate.js off pilot
node season7/helixmove/validate.js repeat pilot
node season7/helixmove/report.js pilot dev rescue off repeat
node --test test/helixmove.test.js
```

For a dedicated host set the worker cap to the allocated thread count.
The cloud input already contains both policies and all four branches.
The command below schedules 18,432 short games. Retrieve the resulting
`runs/s7/helixmove-cloud.json` before running the trainer.

```sh
node season7/helixmove/shard.js helixmove-cloud runs/s7/helixmove-cloud-in.json
node season7/helixmove/fit.js cloud
node season7/helixmove/validate.js test cloud
node season7/helixmove/report.js cloud test
```

The optional `node season7/helixmove/validate.js large cloud` uses a
separate 12,288-game development schedule for all four mirror opponents,
four conditions, both seats and four actors. No stage consumes schedules
from other studies. The standalone adapter in games.js strips the helix
field before constructing Solstice. Use the fit file's policy with
`{...fit.policy,health:.35,period:16}` for the follow-up version.
