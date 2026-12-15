# Knot · estimating the other build

A Spread Shot opponent can trade projectile speed for durability. Knot estimates its speed level from the same rounded frames the pilot receives. This is a simulator experiment. Matching a speed stat is easier than converting it into a win.

## Perception check

The estimator links visible circles that start near a visible body, using position, size and direction. It keeps one vote per track and refines it for up to seven ticks. A fan signature and three consistent votes are required before the estimate can drive a decision. On a missing or late observation, the pilot can keep driving without a new estimate.

The first approximation modeled distance in simulation units as `v × t + 295 × (1 − 0.9ᵗ)`, where `v = 20 + 3 × speed`. Allowing an extra `0.9 × v` in the decaying component improved the number of correct rounded estimates on the same sample at tick 96 from 69 to 206 of 206 reports. Both versions abstained on 18 of the 224 openings.

The [second sample](changed.json) switched the observing pilot, changed every opposing build, and used fresh starts. Each of the eight levels appeared in all 14 settings, with three starts and both seats. A report must be available at the checkpoint to count.

| Tick | Openings | Reports | Rounded correctly | No report |
|---:|---:|---:|---:|---:|
| 32 | 672 | 554 | 552 | 118 |
| 96 | 672 | 645 | 645 | 27 |

This includes the randomized physics setting, where 44 of 48 openings had a report at tick 96 and all 44 were correct. The other settings also include dropped frames, delivery jitter and camera gaps. All of the opponents here are Spread Shot. This check measures speed estimates conditional on a mirror and does not establish class recognition on other opponents. These partial observations stay out of the completed game ledger.

## Learning

The speed-5 build equips Variable with server stats 0/7/7/7/5/4/3/0. [The collection](knot-both.json) covered 957 games, 712,185 ticks and 5,202 choices. Of 240 starting positions including both seats, 239 supported the original pilot and three exploratory continuations. Outcomes varied in 173 of these groups.

The [Gust trainer](../gust/README.md) fits two seeds for each of Monte Carlo and Double Q. Each has two attention heads over up to 16 objects, residual connections, a 32-unit GRU, a value head and eleven advantages. It can defer to the pilot, choose one of eight movement rules or change the aim. The first choice can occur from tick 48, with at least 112 ticks between decisions. After recent damage the movement correction backs off. Local estimates enter both the network and the movement forecast. Blind keeps the same confirmation requirement but plugs in speed 5 for the opponent. It can still infer speed indirectly from the visible objects.

## First matched comparison

[Development results](http://127.0.0.1:8765/studies.html?study=knotdev) use the six training opponents on new starts. Each arm played 192 games across four settings. Draws at 1,050 ticks earn half a point. The paired intervals resample starts within opponent and setting, with both seats together. Four starts per cell make these intervals approximate. This is exploratory evidence.

| Policy | Wins / losses / draws | Score | Difference from pilot in points with 95% interval |
|---|---:|---:|---:|
| Pilot | 33 / 25 / 134 | 52.08% | Reference |
| Guard | 52 / 59 / 81 | 48.18% | −3.91 [−8.85, +1.30] |
| Dart | 21 / 159 / 12 | 14.06% | −38.02 [−41.41, −34.64] |
| Monte Carlo | 32 / 24 / 136 | 52.08% | 0.00 [−0.52, +0.52] |
| Blind | 35 / 28 / 129 | 51.82% | −0.26 [−2.34, +1.82] |
| Double Q | 32 / 20 / 140 | 53.13% | +1.04 [−1.04, +2.86] |
| Double Q with no margin | 48 / 27 / 117 | 55.47% | +3.39 [−0.78, +7.81] |

The direct gain from using the measured speed was +1.30 points [−0.52, +3.13]. It remains uncertain. Removing the 0.045 margin changed commands in 150 games versus 56 with the margin. The highest-scoring arm was selected among several candidates.

In the [timing check](cost.json), a frozen pilot generated 5,873 delivered frames from 16 streams. With one warmup and five rotated runs on Apple silicon, the median CPU cost per frame was 234 µs for Pilot and 252 µs for Double Q. Their wall-time 95th percentiles were 482 and 524 µs. Other jobs were running during measurement. These numbers exclude simulator time and controller construction.

## Transfer to six unfamiliar pilots

On [288 new games per policy](http://127.0.0.1:8765/studies.html?study=knottransfer) across six unfamiliar opponents and six settings absent from the pilot fit, the representative gain reversed. The time limit increased to 1,500 ticks. Double Q scored 57.47% (99 wins, 56 losses, 133 draws) versus 58.68% for the unmodified pilot (109 / 59 / 120). The difference was −1.22 points [−2.60, +0.17]. Replacing the opponent speed with 5 scored 57.81%. Using the measurement changed the score by −0.35 points [−1.74, +1.04] relative to that control.

Greedy, the best development arm, scored 55.56%, down 3.13 points [−6.08, −0.17] from the pilot. Monte Carlo scored 59.72%, a change of +1.04 points [0.00, +2.26]. None of these estimates warrants a change to the default policy.

## Reproduction

From `rikhil/`, inspect the archived probes, two fits per estimator, and per-game outcomes.

```sh
node season7/knot/probe.js report changed
node season7/knot/data.js audit knot
node season7/knot/study.js report knot dev transfer
node --test --test-concurrency=1 test/knot.test.js
```

To retrain in a clean results directory, use the [project setup](../../README.md#setup) and [PyTorch requirements](../gust/README.md). The training command writes ignored trajectory files. The probe runner protects existing archives, so use the report command above when they already exist.

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node season7/knot/data.js run knot
python3 -B season7/gust/fit.py knot --variant both --count 2
node season7/knot/data.js export knot both 2
node season7/knot/study.js run knot dev transfer
node season7/knot/cost.js
```

To load the tested actor, call `actor(setup('knot','dev'),'DoubleQ')` from [study.js](study.js). Pass its returned build to the simulator and the full weights to `createAgent`. Each duel needs a new instance.
