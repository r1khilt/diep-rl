# Posterior

Run from rikhil with the pinned simulator built.

```sh
node --test test/posterior.test.js
node season7/posterior/run.js
node season7/posterior/report.js
```

The actor shares SafeStill movement, the Orbitals launch schedule and its contact planner. For each proposed aim, it averages the Intercept and Medium transverse forecasts with the Orbitals distribution conditional on that aim. Medium is the frozen intercept-medium-fit model.intercept.net from the 3,072-game fit (485,313 labels). Those training games are excluded from the comparison.

Each duel starts with uniform weights. At the predicted arrival tick we measure transverse error in the original forecast frame using only the delivered camera. We discard predictions spanning any loss of sight or skipped tick. For the chosen aim only, multiply each weight by its observed bin likelihood raised to 0.20, normalize and mix in 3% uniform mass. This tempered Bayesian update reduces the influence of overlapping prediction windows and allows recovery after a style change. The fixed control sets the exponent to zero. Neither variant gets opponent identity, health adjudication, hidden state or future labels.

For dispatch before Orbitals, pass the Orbitals local model with an extra posterior field containing mode (adaptive or fixed) and medium (the contents of medium.json). Call createPosterior(weights,side,base) from index.js, where base is the SafeStill actor obtained after stripping posterior, orbitals and intercept. run.js works independently of shared dispatch.

The test loops twice over standard, physics, arena and open, then Flow, Current, Shadow, Squall, Intercept and Orbitals, with seats 0 and 1 innermost. Start seeds increase from 1410000000 through 1410000047, shared across both seats and all five actors. Each evidence record is [outcome,ticks] with outcomes +1/0/−1. Games stop at death or 1,500 ticks. Points give half credit for draws. report.js computes adaptive minus each control, averaging seats within each start before an approximate 95% paired t interval (47 df). Intervals are exploratory without multiple comparison adjustment. Timings measure elapsed microseconds per actor call including movement under concurrent local load.

## Local pilot

480 games, 485,592 ticks in 47.07 s on three workers. Adaptive processed 22,439 matured forecasts. Fixed tracked 22,870 without changing weights.

| Actor | W/D/L | Points % | µs/frame |
|---|---:|---:|---:|
| Adaptive | 63/21/12 | 76.56 | 77.7 |
| Fixed | 59/21/16 | 72.40 | 75.0 |
| Intercept | 61/23/12 | 75.52 | 68.8 |
| Medium | 51/33/12 | 70.31 | 66.1 |
| Orbitals | 61/20/15 | 73.96 | 93.8 |

Adaptive led by 4.17 percentage points against the fixed blend (interval −5.92 to +14.25) and 1.04 against the strongest singleton Intercept (−8.66 to +10.74). Every interval includes zero. This pilot does not establish a gain.

## Six-shard study

From rikhil, generate the fixed inputs and package the evaluator in a fresh directory.

```sh
node season7/posterior/recipe.js
S7_STANDALONE=1 node season7/cloud/pack.js cloud-posterior posterior/scale runs/s7/posterior-{1,2,3,4,5,6}-in.json
```

For each N from 1 through 6 use entry `posterior/scale`, name `posterior-N` and argument `runs/s7/posterior-N-in.json`. Example inside the package for shard 1 and, separately, aggregation from rikhil after all results return.

```sh
S4_MAX_WORKERS=14 node season7/posterior/scale.js posterior-1 runs/s7/posterior-1-in.json
node season7/posterior/combine.js
```

Each input carries every model. Worker count respects S4_MAX_WORKERS (default two), S4_WORKERS and available parallelism. The evaluator atomically saves runs/s7/TAG.json every 80 games. Rerun with the same tag, input and code in the same directory to skip completed starts. If moving machines, restore that JSON at the same path first. Checkpoints verify the input digest and game/tick accounting. Each non-null row covers one start, with five actor codes in Adaptive, Fixed, Intercept, Orbitals, NoAction order for seat 0 then seat 1. Codes are 4 × ticks + result + 1. Five elapsed actor times in microseconds and two matured-label counts follow. A null row means unfinished.

There are 38,400 games at up to 1,500 ticks. Each of 16 opponents faces five policies twice per start across 48 starts per condition. Every policy acts each tick. Standard, physics, arena and open form the full-rate panel. Lag adds delayed observations and input jitter. NoAction uses Orbitals with the action feature set to zero while still aiming and moving. The held subset comprises Surge, Stone, Shift, Breakwater, Flank, Factory, Overlord and Spread. These were held out of the 480-game pilot, with no claim about their use in earlier model training. The remaining eight are Flow, Current, Shadow, Squall, Intercept, Orbitals, Response and SafeStill. All starts are fresh.

The summary in runs/s7/posterior-summary.json uses Adaptive minus each control and 2,000 paired bootstrap draws stratified by condition, keeping both seats together. Fixed is the main comparison for the effect of updating weights. Other comparisons and subsets are exploratory. Timing includes the actor call and excludes simulator stepping and model setup. Concurrent scheduling affects this estimate.

For a short functionality check only, run

```sh
node season7/posterior/recipe.js smoke
S4_MAX_WORKERS=2 node season7/posterior/scale.js posterior-0 runs/s7/posterior-0-in.json
node season7/posterior/combine.js smoke
```

The local smoke completed 160 games in 37,804 ticks. A standalone package replay matched all outcomes, durations and update counts. Restoring one missing ten-game row matched as well. These replays contribute no new starts.
