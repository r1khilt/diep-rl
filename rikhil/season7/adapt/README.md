# Adapt

[Flip](flip.json) adapts the visible-shot Breakwater controller to
changes in Spread Shot cadence using the delivered camera alone.
It retains Tidal's build, movement and aim fallback. The controller
receives no settings, seed, seat or rival identifier. The simulator
provides those values to the evaluation harness for adjudication.

## Why the original timing failed

SafeStill assumes six staggered releases in each 16-tick period.
A change of one tick in the period moves every release relative to
this schedule. Smaller changes can shift one or more wings even if
the center still repeats every 16 ticks. When the controller aims
at the wrong time the intended shot can go out under a different
command.

The [camera monitor](clock.js) subtracts the previous camera position
from the current friendly shot positions in world coordinates. A new
center shot appears as one larger circle. The angle between two new
wings identifies which pair was released. It votes on a 16- or
17-tick period from successive appearances of each group. A second
set of votes estimates the offset of each wing pair separately. At
least five repeated intervals, two observations per wing group,
twelve releases in total and ordered offsets are required before
the override can activate. Gaps in camera delivery disable it.

The monitor also matches each new release to a position four ticks
later and estimates speed. The distance estimate includes a small
forward step on the first frame, then exponential drag toward cruise
speed. Body motion is removed using camera position. Direct estimation
of recoil from single-frame velocity changes would be unreliable here.
Each modeled impulse is below one camera pixel, while positions are
rounded to whole pixels.

[The controller](index.js) waits at least 48 ticks, requires a
recognized visible Spread Shot rival and replans from the visible
shots. When the release schedule agrees with the original schedule
it keeps SafeStill's decisions. Otherwise it supplies Breakwater's
aim solver with the group predicted to appear two ticks later.
[Tune](tune.json) uses the side of the fan associated with that
group. Flip chooses the forward-facing side using elapsed camera
time and switches every eight ticks. Only the firing choice uses
the remapped group. The steering policy always sees real elapsed
time. The selected variants use timing alone. Speed adjustments
were explored separately.

## Independent sensor check

Development used 10 standard and 40 perturbed traces. A [second set
of 50 traces](verification.json) checked the frozen detector.
Unmodified Tidal played both seats in each simulation. The detector
saw just the first camera. At ticks 50–149 the observed group was
compared with the prediction made two ticks before. A predicted group
without a subsequent visible release counts as an unmatched prediction.

| Profile | Fixed schedule correct | Measured schedule correct | Unmatched predictions | Mean speed scale error at tick 48 |
| --- | ---: | ---: | ---: | ---: |
| Standard | 379 / 379 | 379 / 379 | 1 | 0.20 percentage points |
| Perturbed | 530 / 1,466 | 1,466 / 1,466 | 0 | 0.28 percentage points |

Only detected releases enter the denominators. The verification
checks agreement with later observations, without access to hidden
projectile identity. Observations within each trace are correlated.
At tick 144 the mean absolute speed scale errors were 0.11 and
0.16 percentage points respectively.

## Selection

Two [development screens](development.json) used perturbed physics
against Tidal. Each start was played in both seats with a cap of
1,500 ticks. Results are wins, losses and draws. The first eight
starts tested ten policies. Tune finished 9–3–4 and Flip 10–4–2.
Changing the estimated flight distance also produced 7–6–3 for
Scale and 7–3–6 for Catch. Falling back to the parent on a changed
schedule produced 6–4–6.

| Second screen, 16 new starts | Result |
| --- | ---: |
| Tidal | 9–9–14 |
| SafeStill | 9–15–8 |
| Tune | 15–5–12 |
| Flip | 16–2–14 |
| Tilt | 13–6–13 |

In the second screen, 11 starts had a measured 17-tick period.
SafeStill went 1–15–6 on those starts and Flip went 9–1–12.
Three other starts had displaced wings at 16 ticks. SafeStill
went 5–0–1 there and Flip went 4–1–1. Two starts had the usual
timing and the controllers produced the same results. Selection
used both screens. Flip was frozen before the next comparison.

## Independent confirmation

The [paired comparison](confirmation.json) used 48 new perturbed
starts against Tidal and 24 disjoint standard starts. All three
controllers played both seats. Results are wins, losses and draws.

| Condition | Tidal | SafeStill | Flip | Flip score | Gain vs SafeStill, 95% interval |
| --- | --- | --- | --- | ---: | --- |
| Perturbed physics | 26–26–44 | 24–44–28 | 51–14–31 | 69.27% | +29.69 points [+20.31, +39.58] |
| Standard | 13–13–22 | 25–15–8 | 25–15–8 | 60.42% | 0 points [0, 0] |

Flip turned 23 prior losses into wins and 11 into draws. It also
lost two prior wins and two prior draws. The loss rate fell by 31.25
percentage points [−42.71, −20.83]. The perturbed score interval
was [61.98%, 76.56%]. On standard starts every individual Flip
outcome matched SafeStill. Their shared score interval was
[46.88%, 73.96%].

| Measured schedule in perturbed games | Starts | SafeStill | Flip | Gain |
| --- | ---: | --- | --- | ---: |
| 17-tick cycle | 28 | 5–33–18 | 27–6–23 | +43.75 points |
| 16 ticks with shifted wings | 13 | 9–10–7 | 14–7–5 | +15.38 points |
| Usual timing | 7 | 10–1–3 | 10–1–3 | 0 points |

The larger gain coincided with the long cycle. These groups are
observational. Other physical settings also varied with each start.
This experiment cannot isolate all of those effects. Results apply
to the offline simulator and these rivals.

## Other classes

A [96-game negative control](control.json) used four fresh starts
per rival in both seats under perturbed physics. Against Quay, Gale,
Maple, Orbit, Direct and Stream, both Tidal and Flip finished 40–7–1.
All 48 paired games matched on result, duration, terminal health,
recorded damage and timeout status. This checks that the fan-specific
override left those games intact.

## Reproduction

Run from `rikhil/` after building the simulator. The comparison
scripts save paired outcomes in `runs/s7/`. Every pair shares the
same starting state and physics settings. Draws earn half a point.
A health lead at timeout has no value. The report resamples whole
starts with both seats together 4,000 times to estimate percentile
intervals. Profiles are measured by replaying the common Tidal
prefix through tick 48, before the first intervention.

```sh
export S4_MAX_WORKERS=3
node --test test/adapt.test.js
node season7/adapt/diagnose.js
node season7/adapt/diagnose.js verify
node season7/adapt/evaluate.js adapt-screen 1190010000 8
node season7/adapt/evaluate.js adapt-repeat 1190020000 16 Tidal,Still,Tune,Flip,Tilt physics Tidal
node season7/adapt/report.js adapt-repeat Flip profiles
node season7/adapt/evaluate.js adapt-confirm 1190030000 48 Tidal,Still,Flip physics Tidal
node season7/adapt/report.js adapt-confirm Flip profiles
node season7/adapt/evaluate.js adapt-standard 1190040000 24 Tidal,Still,Flip standard Tidal
node season7/adapt/report.js adapt-standard Flip
node season7/adapt/evaluate.js adapt-control 1190050000 4 Tidal,Flip physics Quay,Gale,Maple,Orbit,Direct,Stream
```
