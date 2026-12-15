# Sonar

A learned switch between Polar and Solstice (Glint Aim). Call
`createSonar(weights, side, base)` once per game. Construct base
without sonar and glint. The wrapper runs both policies through one
shared base action. Use the Sonar export from panel.js.

## Reproduce from rikhil/

```sh
export S4_MAX_WORKERS=3
node season7/sonar/collect.js 8
runs/s7/torch-env/bin/python -B season7/sonar/fit.py
cp runs/s7/sonar-{fixture,full,mean,frame}.json season7/sonar/
node season7/sonar/panel.js 2 1421000000
node season7/sonar/report.js runs/s7/sonar-panel.json
node --test test/sonar.test.js
```

Use CPU PyTorch with one thread. The shell copy replaces the checked-in
models, so skip it to benchmark the shipped weights. For a larger run
use 64 collection starts per condition (8,192 episodes), refit and copy,
then use 32 panel starts and seed 1422000000 (24,576 games). Preserve
the pilot separately. Raw run files overwrite on each invocation.

## What the model sees

From the first twelve live frames containing hostile objects other than
the body, take up to twelve objects nearest the enemy body or camera
center. Inputs include size, shape, shot count, distances and angular
relationships. A 10-unit tanh encoder scores each object with a learned
query. Softmax-weighted pooling feeds a 10-unit tanh RNN and logistic
head. Mean replaces attention with uniform pooling. Frame resets the
hidden state every observation. Both controls were retrained. The
classifier has 361 parameters. No opponent identifier enters the policy.

Above or at 0.88 the switch latches Glint. At or below 0.12 after four
observations it latches Polar. Otherwise use the Facets cue and keep
its current choice at observation twelve. These thresholds are heuristic.
The switch uses confidence in a style label, not a calibrated win rate.

Training collected 1,024 Polar trajectories capped at 180 ticks
(173,552 ticks, 1,023 nonempty sequences). First-wave Wild labels
favor Glint for Ranger, Assassin, Octo Tank and Triple Twin. Triplet,
Booster, Auto Gunner and Auto 5 favor Polar. This prior can be wrong.
The pilot changes gap, orbit, turn and chase, and holds out Fighter
and Twin entirely. Compare across both seats, eight conditions and
fresh seeds with half credit for draws. The report times only the
recurrent classifier on precomputed tokens, excluding both pilots.

## Pilot on changed tactics

| Policy | W/L/D | Score |
|---|---|---|
| Mean | 228/15/13 | 91.60% |
| Glint | 226/15/15 | 91.21% |
| Frame | 224/14/18 | 91.02% |
| Sonar | 224/15/17 | 90.82% |
| Facets | 218/18/20 | 89.06% |
| Polar | 204/32/20 | 83.59% |

Across 1,536 games and 611,079 ticks, Sonar beat Facets by 1.76
percentage points (paired bootstrap interval +0.39 to +3.13), with
much of the gain on Triple Twin. Against Glint it scored −0.39 points
(interval −2.34 to +1.76). No demonstrated advantage for attention
or memory here. Mean deserves a larger comparison before promotion.
On the twelve-frame fixture the local classifier averaged 3.06 µs
per frame for Sonar, 2.23 for Mean and 2.07 for Frame.
