# Estrel · Factory challenger

Keep School. Factory failed to take a majority against the current Spread Shot leaders. These are offline simulation results. No live games or sealed evaluations were used.

| Fresh starts | School W/D/L | Estrel W/D/L | Score change, points (95% interval) |
|---|---|---|---|
| Vortex |121/1/214|130/1/205|+2.68 (−2.23 to +7.44)|
| Rapid5 |145/0/191|133/0/203|−3.57 (−8.63 to +1.79)|
| Haven2 |170/0/166|166/2/168|−0.89 (−6.10 to +4.32)|
| Leaders combined |436/1/571|429/3/576|−0.60 (−3.57 to +2.43)|
| Eight additional pilots |493/1/850|471/0/873|−1.67 (−4.06 to +0.71)|

Each start uses both seats, 14 conditions, 12 starts per leader and condition, six per additional pilot and condition. Scores give half credit for draws. Paired bootstrap uses 4,000 resamples within opponent and condition, grouping seats. Leader seat changes were +0.50 and −1.69 points. Additional opponents comprise Dual5, Arc and six related Dual5 variants, held out until freeze. Shared ancestry limits generalization.

## Search

Training fitted a shared-axis ridge predictor from later camera observations over 360 School games. The first screen tested forecast corrections and varying cursor distance to steer the group while preserving a unit's firing direction. A second screen searched two-leg pursuit trajectories. Its best planner won 31/72 versus School's 35. Evolution used 14 batches of 16 challengers plus School, varying steering, timing, prediction, cursor geometry and stats. Qualification ranked candidates by gains relative to contemporaneous School shrunk toward zero by three rounds of prior weight, retaining diverse variants and testing three additional speed allocations. Selection rewards wins, discounts draws to one quarter and includes a small health and time term.

Finalist3 won 118/252 versus School's 105 in qualification. Its frozen parameters in local.json use standard Factory stats 5/7/7/7/7/0/0/0 with changed aim and movement. The optional predictor, cursor adjustment and trajectory search were absent. Pass the file contents to createEstrel(parameters, side) or use the School agent directly with that object. The saved change counter detects only intercept overrides.

On a separate 336-game ablation panel, Estrel won 132, School 140, reverting aim 154, reverting movement 148. These exploratory results suggest testing interactions before combining improvements. No reselection followed. Median replay cost on shared School camera frames was 89.83 µs per call for Estrel versus 91.16 for School, seven alternating passes after two warmups, excluding construction and simulation.

## Reproduction

Run from rikhil with simulator dependencies installed. Training and evaluation overwrite this directory's JSON files. Use audit.js alone to verify saved results, with full as its argument to replay every game.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for stage in fit screen routes evolve qualify evaluate cost audit
do
  node --single-threaded-gc --v8-pool-size=1 season7/estrel/$stage.js || exit 1
done
node --single-threaded-gc --v8-pool-size=1 --test test/estrel.test.js
```

21,780 study games, 5,110,814 simulation ticks, 1,780.73 seconds of recorded batches. Timing clips and verification excluded. Default audit reproduced 582 endpoint games and regenerated selection. Eight tests passed.
