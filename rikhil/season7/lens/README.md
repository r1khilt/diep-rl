# Lens

Lens is a Streamliner counter for [Aurora](../../models/aurora.json).
A Streamliner can see a Spread Shot rival from farther away, especially
when it keeps a vertical separation. Lens uses recent rounds and earlier
sightings to estimate where the opposing body is headed. A learned aim
correction and a path planner then use those estimates in the primary
offline duel simulator.

**The recommended pilot uses [Guarded Lens](guard.js).** On a fresh
comparison against six Streamliner policies it went 143–0–1, the same
as the unguarded pilot. Against four related turret classes, it won all
120 games and recovered two losses and two draws. The evidence below
distinguishes the original pilot from the guard follow-up.

The standalone [adapter](games.js) calls the frozen Aurora on every
delivered frame and applies Lens last. All learned inputs come from the
player's own delivered images and commands. The controller receives the
public map side. It has no access to the opponent's camera, opponent
inputs, actual transport profile, server state, seed, seat or class name.

```js
import {read} from './season6/common.js'
import {createAgent} from './season4/agents.js'
import {createGuardedLens} from './season7/lens/guard.js'
const net=read('season7/lens/network.json')
const pilot=read('models/aurora.json')
const weights={...pilot,lens:{mode:'learned',net}}
const act=createGuardedLens(weights,3000,createAgent(pilot,3000))
```

## Reconstructing a hidden source

The [tracker](source.js) follows small red rounds across gaps of up to
five ticks in world coordinates. It greedily links plausible velocities
using speed and direction changes. It projects the most distant incoming
rounds backward toward the estimated depth of their origin. It downweights
unlinked rounds and rejects an incoherent direction. Recent visible body
motion supplies a second estimate under nominal drag. The tracker blends
toward the back-projected origin during the first 22 ticks out of view.
Without a recent sighting it uses an approximate range, capped by the arena.
A predicted position is never used as a training label.

Activation requires several observations with at least three small rounds,
two linked rounds and a coherent source. A central Spread Shot pellet, a
large round or another shape excludes the controller for the rest of the
match. A fading small round can appear at radii 11, 12, 13, 15 or 16.
These do not veto the tracker. Several auto-turret classes can still
resemble the target. The first 25 ticks always stay with Aurora.

[Timing](index.js) uses the observed staggered fan, Drift's matching of
prior commands and the two-tick timing estimator from Swell. The launch
position and nominal crossing come from Squint's motion estimate. One new
36-byte input includes range, crossing time, time since the last sighting,
inferred delay, both velocities, arena walls, viewport proximity, the last
known position and velocity, incoming ray direction, and recent changes
in the estimated body and source positions. These histories span 4 to
34 ticks. Each feature pair represents forward and transverse components.

When a later delivered frame at the crossing, or up to two ticks later,
contains the opponent, the logger can measure the signed transverse miss.
If the body is absent it discards the pending example. The measured
target is the opposing body's displayed world position on that later frame.
This produces several types of data.

* Visible examples start with an observed rival.
* Hidden examples start without a visible rival and require a future
  reappearance. Long disappearances are underrepresented.
* Cropped examples begin with a rival visible on the real camera but
  outside a second tracker's 65% viewport. The second tracker observes
  only the cropped stream throughout the game. Its label comes from the
  later real camera. The original pilot always uses the real image.

The second tracker adds training examples only. It never changes the
pilot's trajectory. Inference uses one full camera. The fit uses Intercept's
reflected 36–48–32–17 network and probability calibration. Each bin gives
a possible transverse residual around the delayed geometric estimate.
Bin spacing grows with flight time and age of the last body sighting.

The [planner](policy.js) chooses among 13 lateral offsets and the original
bearing by expected overlap with the rival. It separately projects visible
incoming rounds over 26 ticks and estimates the closest approach for nine
movement options, including coasting. The steering objective balances
closing distance, mild lateral motion, the pilot's original command and
the cumulative danger from each trajectory. This risk estimate ignores
blocking and uses nominal shot speed and drag. It can overestimate danger
from disappearing rounds.

## Pilot training and forecasts

The [training record](training.json) covers 384 starts, 768 games and
501,852 ticks. Each block of 16 starts balances Stream and Direct with
standard, arena, open, perturbed physics, lag and arrival conditions.
Lag and arrival appear twice. Each successive group of 128 starts has
80 for fitting, then 16 each for validation, temperature calibration and
testing. Both seats, all nearby predictions and any cropped records from
a start stay together.

Of 263,476 eligible predictions, 99,864 received a later label. These
include 15,643 natural reappearances and 40,846 synthetic crops. The
training, validation, calibration and test splits have 59,634, 13,576,
12,600 and 14,054 labels. Validation selected epoch 8 of 24. The fitted
temperature was 1.0. Test negative log likelihood was 1.961 against 2.699
for the symmetric training prior.

| Test subset | Labels | Lens | Coast | Linear lead | Aurora |
|---|---:|---:|---:|---:|---:|
| Visible | 6,108 | 56.01% | 13.52% | 33.06% | 15.37% |
| Natural reappearance | 2,102 | 31.78% | 19.55% | 19.74% | 10.80% |
| Synthetic crop | 5,844 | 43.12% | 20.29% | 20.53% | 20.24% |
| All | 14,054 | 47.03% | 17.24% | 25.86% | 16.71% |

The [diagnostic](diagnose.js) measures geometric overlap at the estimated
crossing on the original trajectory. It ignores scatter, projectile
collisions and the opponent's reactions to a different aim. On cropped
examples, Aurora's bearing came from the full camera. Coast aims at the
drag projection. Linear lead continues the estimated transverse velocity.
On natural reappearances, mean miss fell from 215.7 camera units with
Aurora to 85.3 with Lens. That subset includes only successful
reacquisitions. Label counts do not represent independent games.

Two [independently refitted controls](ablations.json) use the same
test starts and labels. Snapshot zeroes the final 22 input bytes,
retaining the current geometric estimate and velocity while removing
earlier body observations, ray features and multi-step histories.
Natural excludes cropped examples from fitting, validation and calibration.
The [refits](ablate.py) use the pilot optimizer and starting random seed.

| Model on natural reappearances | Mean miss | Negative log likelihood | Geometric overlap |
|---|---:|---:|---:|
| Snapshot | 100.7 | 2.120 | 30.49% |
| Natural | 86.8 | 2.012 | 30.64% |
| Lens | 85.3 | 1.988 | 31.78% |

History helped the displacement estimate. The improvement associated with
adding cropped examples was small. The Natural comparison also changes
the amount of training data. These checks concern forecast errors only.

## Paired game tests

A win scores one, a draw half and a loss zero. True health is used by
the simulator for adjudication. No health tiebreaker is used. All policies
play the same opening in both seats, and every opponent and condition has
a disjoint block of starts. The [intervals](../drift/report.js) resample
whole paired starts 4,000 times within opponent and condition. They apply
to one comparison at a time. The [game loop](games.js) uses the primary
league layouts, perturbed physics and delayed held inputs. It repeats the
last command on alternate ticks in arrival. The recording path was checked
against the original league on standard, lag and arrival.

The [screen](screen.json) used three starts per opponent and condition
against Stream and Direct in standard, open, lag and arrival. Each game
had a 1,250-tick limit. Lens won all 48 of its games, Aurora went 32–10–6
and Intercept went 22–21–5. Aim changed aim alone and went 36–7–5.
Dash removed route risk and went 22–26–0. The three other movement
options scored between 96.88% and 97.92%. This small screen selected the
default planner. It gives an optimistic estimate of its strength.

### Independent Streamliner policies

The [held comparison](confirmation.json) used four related Wild variants
from Lookout's primary simulator panel. All were excluded from fitting
and the initial screen. Drift has a faster lateral reversal, Long has
more health and wider vertical spacing, Slow has slower shots and Fast
prioritizes movement speed. Their shared Wild code limits how widely
these results can be generalized. Six policies faced 96 fresh starts,
four per mode and rival, in both seats with a 1,500-tick cap. Counts are
wins, losses and draws in that order.

| Controller | Full rate | Delayed | Overall | Score |
|---|---:|---:|---:|---:|
| Lens | 123–0–5 | 61–2–1 | 184–2–6 | 97.40% |
| Coast | 118–3–7 | 57–3–4 | 175–6–11 | 94.01% |
| Move | 100–26–2 | 51–10–3 | 151–36–5 | 79.95% |
| Visible | 95–24–9 | 49–11–4 | 144–35–13 | 78.39% |
| Aurora | 85–36–7 | 47–16–1 | 132–52–8 | 70.83% |
| Intercept | 85–36–7 | 25–34–5 | 110–70–12 | 60.42% |

**Lens gained 26.56 percentage points over Aurora** with a paired 95%
interval from 21.61 to 31.51. Full rate includes standard, arena, open
and perturbed physics. The two delayed formats differ. In lag, Lens
won 30 of 32 games and Aurora won 29. In arrival, Lens went 31–0–1
and Aurora went 18–13–1. The four opponents also differed. Lens won
all 48 games against Drift, went 46–2–0 against Long and went 45–0–3
against each of Slow and Fast.

* Coast uses the same estimated position, timing and route planner with
  no learned correction. Lens improved by 3.39 points (0.26 to 6.51).
  The difference is concentrated in Drift and Long.
* Move keeps Aurora's aim and uses the new movement planner. Lens
  improved by 17.45 points (13.28 to 21.61).
* Visible uses the complete Lens controller only while the opposing body
  is onscreen. Lens improved by 19.01 points (14.32 to 23.96). This
  comparison changes movement and aim together while the body is hidden.

The largest gains involve the pursuit and aiming rules working together.
The smaller gap against Coast measures the additional effect of the fitted
distribution on this panel.

### Fresh starts against Stream and Direct

The [second comparison](known.json) used the two original opponents on
60 disjoint starts, five per opponent and mode. Both were used in training.
Lens went 58–1–1 against Stream and 60–0–0 against Direct. Across both,
Lens scored 98.75% (118–1–1), Aurora 71.67% (84–32–4) and Intercept
57.92% (66–47–7). The paired gain over Aurora was 27.08 points (19.58
to 35.00). Coast went 105–1–14, a 5.42-point difference in favor of Lens
(2.08 to 8.75). Move went 75–43–2 and Visible went 77–39–4.

| Timing | Lens | Aurora | Intercept |
|---|---:|---:|---:|
| Full rate | 79–0–1 | 53–23–4 | 53–23–4 |
| Lag | 20–0–0 | 19–1–0 | 9–8–3 |
| Arrival | 19–1–0 | 12–8–0 | 4–16–0 |

### Distinguishing auto turrets

A [300-game activation check](controls.json) used all 47 other legal
classes, Aurora, Cover and Direct. Six games per opponent included both
seats on standard, lag and arrival at a 500-tick cap. Lens changed an
action in all six Direct games and 11 of 294 other games. False activations
occurred against Auto Gunner once, Auto 5 four times, Auto 3 twice and
Auto Smasher four times. The [follow-up](fallback.json) paired those
four preset classes across 72 starts and both seats with a 1,500-tick
limit. Aurora went 144–0–0. Lens went 141–3–0. All three losses were
against Auto 5, one each in standard, lag and arrival.

The first [guard](guard.js) detected two small rounds simultaneously
within 95 camera units of the visible opposing body. The Streamliner
launches sequentially. Multiple close rounds suggest a turret battery
or a Spread Shot pair. The guard permanently hands control back to the
base pilot after such a sighting. The original Lens controller and its
training remain unchanged. On the [same 144 games](replay.json) the
guard recovered all three losses. That replay used the starts that
motivated the change, so it is development evidence.

The wide guard also won [192 fresh auto-turret games](turrets.json)
against 185 wins and seven losses for unguarded Lens. However, it
rejected 138 of 144 games in a [Streamliner check](guarded.json).
Guarded Lens scored only 79.51% against the original 98.26%. Adjacent
Streamliner rounds can appear close together along a shared bearing.

The revised guard requires two small rounds within 73 camera units of
the rival and more than 18 units apart. Its thresholds were chosen after
inspecting the earlier games. The following checks use fresh starts.

* In [120 turret matchups](tight.json), Guarded Lens and Aurora each
  won every game. Unguarded Lens went 116–2–2. The guard rejected 46
  games and still allowed changes in 25 games. Some rejections can occur
  after an earlier intervention.
* In [144 Streamliner matchups](verify.json) across six opponents and
  four modes, the guard rejected one game. Guarded and unguarded Lens both
  went 143–0–1, with the same result in every game. Aurora went 104–29–11.
  The guarded pilot gained 23.61 points over Aurora (18.40 to 28.82).

The guard remains a heuristic. It can still activate against unrelated
classes before a distinguishing volley becomes visible. The last two
panels check the selected rule against familiar families on new starts.
They do not establish multiplayer or live-game performance.

The archived pilot covers 5,844 physical games and 2,692,746 simulation
ticks, including replays and controls. These counts exclude smoke checks,
unit tests and the independent larger training run.

## Replay and scale

From `rikhil/`, use Node and the primary simulator dependencies. The fit
also needs NumPy and PyTorch. The checked-in pilot network allows replay
without refitting. Refitting can vary across platforms. All generated
outputs go under `runs/s7/`.

```sh
export S4_MAX_WORKERS=3
cfg=runs/s7/lens-pilot-in.json
fit=runs/s7/lens-fit.json
modes=standard,arena,open,physics,lag,arrival
actors=Lens,Coast,Move,Visible,Aurora,Intercept
node season7/lens/config.js lens-pilot-in 1310100000 384 1250
node season7/lens/shard.js lens-pilot "$cfg" 0 384
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 python3 -B season7/lens/learn.py \
  lens-fit "$cfg" runs/s7/lens-pilot.json --threads 2
node season7/lens/diagnose.js lens-training "$fit" runs/s7/lens-pilot.json
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 python3 -B season7/lens/ablate.py \
  lens-ablations "$cfg" "$fit" runs/s7/lens-pilot.json
node season7/lens/evaluate.js lens-screen "$cfg" "$fit" 1311000000 3 1250 \
  standard,lag,arrival,open Stream,Direct Lens,Aim,Dash,Skate,Charge,Guard,Aurora,Intercept
node season7/lens/evaluate.js lens-confirm "$cfg" "$fit" 1312000000 4 1500 \
  "$modes" Drift,Long,Slow,Fast "$actors"
node season7/lens/evaluate.js lens-known "$cfg" "$fit" 1313000000 5 1500 \
  "$modes" Stream,Direct "$actors"
node season7/lens/controls.js lens-controls "$cfg" "$fit" Lens
node season7/lens/fallback.js lens-fallback "$cfg" "$fit"
node season7/lens/check.js lens-replay "$cfg" "$fit" 1314100000 6 other wide
node season7/lens/check.js lens-turrets "$cfg" "$fit" 1314200000 8 other wide
node season7/lens/check.js lens-guarded "$cfg" "$fit" 1314300000 3 stream wide
node season7/lens/check.js lens-tight "$cfg" "$fit" 1314400000 5 other
node season7/lens/check.js lens-test "$cfg" "$fit" 1314500000 3 stream
node season7/lens/report.js season7/lens/confirmation.json season7/lens/known.json
node --test test/lens.test.js
```

The [separate scale recipe](scale.sh) tests the unguarded controller.
It collects 8,192 games in eight
shards. It runs 1,920 fresh games against Stream and Direct and another
2,304 against four related Streamliners. A config signature binds each
shard to the corresponding pilot and roster. The loader checks paired
seats and rejects incomplete or overlapping blocks. Training and
evaluation use disjoint starts from the pilot above.

```sh
S4_MAX_WORKERS=14 PYTHON=python3 bash season7/lens/scale.sh
```
