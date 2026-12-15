# HaloAim

**Use HaloAim with the cadence guard enabled.** On the fresh [cadence
panel](cadence.json), this configuration won 423 of 512 games (82.62%),
compared with 64.26% for Facets and 77.25% for the unguarded version.
The paired gains were +18.36 percentage points (95% interval +14.26 to
+22.46) and +5.37 (+2.44 to +8.01), respectively. Hunter improved from
65.63% to 83.20% against Facets and Predator from 62.89% to 82.03%.
Against the unguarded version, Hunter improved 11.91 points while Predator
fell 1.17 points (interval −5.08 to +2.73). These secondary results
come from 256 new starts, both seats and all eight conditions. The
variation and off-target checks below used the earlier unguarded policy.
All local panels together consumed 11,200 games and 3,178,023 ticks.

HaloAim is a camera-only extension to Facets for the offline Series 7 duel.
Facets remains in control until the camera shows two approaching circles of
different sizes moving in approximately the same direction. The smaller
circle must lead. The gate compares two images, removes camera motion and
checks the separation along and across the path. It latches until the
episode ends. It never sees an opponent name, policy, class, seed, server
state or delivery profile. Create a new adapter for each seat and episode.

## Why the old controllers agree

Hunter and Predator launch a small circle first, followed by a larger
one and sometimes a third. In the [camera probe](probe.js), Hunter shows
radii 10 then 14. Predator adds 17. The first circle permanently disables
Glint's original sparse tracker and can veto Facets' selection. The new
[adapter](index.js) passes the original camera to Facets and advances it
once per distinct tick. After detection it passes a private copy with
those three radii normalized to 14 to an auxiliary Glint. Its learned
weights stay frozen. The optional [second tracker](track.js) keeps radii
separate for motion, estimates where the volley began when the body
leaves view, and scores nine legal moves against predicted crossings.

## Development

The [screen](screen.json) used 256 games across eight configurations.
Each saw the same 32 games. Facets and normalized Glint aim alone each
scored 62.5%. Glint with pursuit scored 90.6%. These four conditions
omitted difficult delivery regimes. Use the independent evaluation for
strength estimates.

The [cross-entropy search](search.json) fits seven continuous or integer
steering parameters with four rounds of 12 policies and 64 games per policy.
Each round changes starts. Carry the leader, sample 11 new policies from
independent clipped Gaussians, and retain four elites. Fitness is 70% mean
score plus 30% score on the weaker of the two matchups. The [selection
panel](selection.json) compares distinct round winners with two hand-tuned
baselines. The [final fit](fit.json) compares its winner with five variants
of the second tracker. The winner of that comparison is frozen for all
following checks. Total search alone is 3,072 simulated games. The original
Glint neural training is excluded.

All four fitted steering policies lost to the hand-tuned dodge candidate
on the first fresh panel. Dodge scored 73.44%, and the strongest fitted
policy by fitness scored 71.09%. On the second panel the custom arc
configuration scored 80.21% versus dodge at 71.35%. Arc uses separate
track sizes, a three-tick movement delay estimate, 21-tick lateral reversals
and recovery of an off-screen direction when the fallback points away.
The selected controller therefore owes its steering to the new tracker
and empirical configuration selection. The continuous parameter search
did not establish an improvement.

## Initial held-out results without the guard

The [target panel](confirm.json) paired both seats on 12 fresh starts
per opponent and condition. Scores give half credit for a draw. Intervals
use 4,000 bootstrap resamples of whole starts within each opponent and
condition. The three reference policies had matching scores. The table
uses Facets as the reference throughout.

| Panel | Games per policy | HaloAim | Facets | Change, percentage points (95% interval) |
| --- | ---: | ---: | ---: | ---: |
| Hunter | 192 | 69.01% | 65.10% | +3.91 (−3.13 to +11.20) |
| Predator | 192 | 78.39% | 60.94% | +17.45 (+9.64 to +25.52) |
| Combined | 384 | 73.70% | 63.02% | +10.68 (+5.34 to +15.89) |
| [Four variations](variation.json) | 192 | 95.31% | 89.58% | +5.73 (+1.56 to +10.42) |
| [40 other Wild opponents](off.json) | 480 | 78.85% | 78.65% | +0.21 (0 to +0.42) |

The combined result is driven by Predator. Hunter alone remains uncertain.
Aim only scored 63.54% and Glint's basic pursuit scored 64.71%. The gate
activated in all 384 target games and all 192 variations. It also activated
in three off-target games. The only aggregate difference there was an
extra win against Sprayer. This sparse check cannot exclude rare regressions.
Variation changes behavior and stats as well as delivery. Against the
aggressive Predator variant the score fell from 91.67% to 85.42%.

Two conditions were large regressions. Arrival fell from 62.50% to 43.75%
and half-rate fell from 79.17% to 42.71%. Burst improved from 14.58% to
65.63%. This prompted a new optional cadence guard. It keeps Facets while
every observed gap is two ticks and releases permanently on any other gap.
The original records and fitted parameters stay frozen.

## Reproduction from rikhil/

```sh
export S4_MAX_WORKERS=1
node season7/haloaim/probe.js Hunter Predator
node season7/haloaim/run.js
node season7/haloaim/train.js
node season7/haloaim/fit.js
for stage in confirm variation off cadence
do
  node season7/haloaim/evaluate.js "$stage" runs/s7/haloaim-fit.json
done
node season7/haloaim/report.js
node --test test/haloaim.test.js
```

The probe displays short camera traces and does not enter scored totals.
Omit the fit filename to use published parameters. Scripts write compact
records under `runs/s7/haloaim-*.json`. The report and tests reconstruct the saved
selection and evaluation schedule without replaying the simulator.

On allocated cloud capacity set S4_MAX_WORKERS to the assigned CPU count.
Run each stage once. The schedules reserve independent seeds and both seats.
The commands below test the recommended guarded version. The corresponding
unguarded stages are large, broad and guard on separate seeds.

| Command | Games | Scope |
| --- | ---: | --- |
| `node season7/haloaim/evaluate.js guarded` | 12,288 | Halo, Facets, Polar and Solstice on both targets |
| `node season7/haloaim/evaluate.js varied` | 3,072 | Halo and Facets on four new variants under four delivery profiles |
| `node season7/haloaim/evaluate.js other` | 20,480 | Halo and Facets on the other 40 Wild policies across eight modes |

For simulator integration, construct the fallback from all fields except
`haloaim`, preserving Facets and Glint, then call
`createHaloAim(weights,side,fallback)`. The local [adapter](games.js)
already handles this. Use `halo({...read('season7/haloaim/fit.json').selected,cadence:true})`
from [run.js](run.js) with the project read helper. This controller is
specific to the frozen Spread Shot build. Performance on other simulators
and real game traffic is untested.
