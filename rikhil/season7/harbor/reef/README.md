# Reef

Reef is an experimental Gunner Trapper correction above the frozen Variable pilot. The pre-existing Harbor controller remains unchanged. All policy inputs are camera observations. The harness reads true HP for scoring and termination.

A red radius-15 triangle paired with a red radius-7 circle within 30 ticks indicates Gunner Trapper. The shared Surge detector rejects Auto Trapper. A separate scout tested earlier recognition from repeated small circles or two at once, ignoring triangular swarms. Neither early route cleared its 1.8 percentage point improvement threshold. Only paired recognition can change aim in model.json.

The pilot estimates fan phase from visible releases. Instead of choosing a single release, Reef blends timing and angular offset across adjacent groups weighted by their fit to the inferred delay. It extrapolates a smoothed opponent velocity, clips predicted position to the map, compensates for own motion and leaves the pilot's movement and buttons unchanged. A gap of five ticks selects the long-delay branch. Otherwise at least two missed intervals and a nonuniform cadence relative to every-other-frame delivery select the shorter-delay branch. Delivery labels are unavailable. A duel can cross branches, so a development group is an imperfect proxy for its eventual route.

## Selection

The first screen compared 12 combinations of wing direction, interpolation and lead with Variable on three opponents. Three finalists entered separate delivery panels with four opponents. The original opponent was shared throughout development. Other policies were seeded mutations. The best long-delay setting locked the wing from the initial relative lateral velocity, scoring 67/29/0 W/L/D against 57/37/2. Shorter irregular delivery selected alternating wings at 133/10/1 against 129/15/0. Both use interpolation and 0.4 lead. No sampled setting cleared the 1.5 percentage point threshold.

The early scout comparison was an independent ablation against Variable. Fresh confirmation evaluates the combined frozen routes across all 14 Polar profiles with eight starts per opponent per profile, both seats, the original and five unseen mutations. A separate stress panel has four other mutations and four unseen delivery profiles. The off-target check is intentionally small, ten policies in three profiles with one start each. Each game caps at 1,500 ticks. A draw earns half a point. Paired 95% intervals resample starts within modes 4,000 times, keeping seats together. They do not account for opponent selection or repeated subgroup analysis.

## Replay

From rikhil/ run sequentially

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 --test-name-pattern=Reef test/harbor.test.js
for step in train early verify; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/harbor/reef/$step.js
done
```

To try the frozen correction, pass model.json, arena side and a fresh Variable controller into createReef from index.js for each duel. Verification saves paired outcome grids with Variable on rows and Reef on columns, ordered loss, draw, win. The changes count is games with at least one aim override. Commands counts all overrides, including a possible numerically identical aim.

## Confirmation and follow-up

Do not enable the combined model. Across 1,344 paired cases it changed 454 games, converting 22 losses to wins and reversing 28 wins. Burst delivery gained seven wins but jitter lost nine. That observation motivated a second experiment, which freezes only the long-delay branch in burst-model.json. Reproduce it after training with

```sh
node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/harbor/reef/verify.js burst
```

This follow-up uses new seeds and nine fresh opponent mutations plus the original, with 30 starts each on burst delivery. A separate check uses five more mutations with eight starts per profile. Both seats play each start. The five-tick camera gap can occur on other profiles. No condition label is available to the actor.

| Model and panel | Variable W/L/D | Reef W/L/D | Games with overrides | Difference in percentage points [95% interval] |
| --- | --- | --- | ---: | --- |
| Combined, 14 modes | 1241/101/2 | 1235/107/2 | 454 | −0.45 [−1.49, +0.60] |
| Combined, four stress modes | 154/38/0 | 152/40/0 | 136 | −1.04 [−6.77, +4.69] |
| Combined, off-target | 55/4/1 | 55/4/1 | 0 | 0 |
| Long-delay only, burst | 397/201/2 | 456/136/8 | 524 | +10.33 [+6.50, +14.08] |
| Long-delay only, six other modes | 398/81/1 | 379/100/1 | 323 | −3.96 [−7.40, −0.52] |

The long-delay branch gained 11.11 points against the nine new burst opponents, with gains of 11.17 and 9.50 across the two seats on the full panel. The original opponent alone went from 35 wins to 37 in 60 games. No individual opponent lost points on that profile. However, heavy and reduced each lost nine wins out of 80 in the separate check. The detector cannot reliably identify the beneficial delay from gap size alone. Keep this as an experimental burst specialist. The evidence does not support unconditional deployment.

Across all panels and searches, the scripts ran 8,784 games and 2,891,951 ticks excluding tests.
