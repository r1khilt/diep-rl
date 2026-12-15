# Arcade

A paired advantage experiment for Spread Shot mirrors under missing or delayed frames. The controller wraps frozen PrismArc over Orrery. It waits until the existing fan detector has identified a Spread Shot opponent, 80 camera ticks have elapsed, at least eight recent target observations have accumulated and at least two frame gaps were visible. The policy receives only delivered frames. No simulator audit data, roster ID or delivery setting enters the controller.

## Training

Replay a common camera prefix with four continuations. Keep preserves the pilot. Align considers multiple launch delays weighted by a causal filter of prior aim commands and visible releases, then chooses an angle by predicted alignment across possible firing groups. Rush closes distance. Weave strafes with periodic reversals. The latter two preserve base aim. Each choice lasts until the game ends and is applied only with a recent target track in range.

A 16-value observation contains the measured cadence, lag estimate, visible health loss and both recent and current range, velocity components and projectile count. Three ridge regressions predict paired score differences to Keep, with ridge strength 34. The best challenger must clear 0.018 predicted gain. Results are wins plus half of draws, with a 1,500-tick limit. Four diagnostic folds hold out entire starts, including both seats. No fit or threshold is adjusted on the final verification.

The four development pilots were Sextant GRU, Equinox, Polar and Orrery. The 288 training starts covered short, half, sampled, burst, uneven and jitter delivery. Two of the 576 seat games never reached the decision point and required no alternative replay. The 574 eligible prefixes gave forced scores of 58.36% for Keep, 43.64% for Align, 25.09% for Rush and 25.96% for Weave. The fit chose Keep 557 times and Align 17 times, improving the in-sample score to 58.80%. Pooled out-of-fold selection lost 4.5 points over 574 decisions relative to Keep.

## Reproduction and integration

Run from rikhil/. The scripts use one sequential simulation process with no worker pool. Outputs replace small local artifacts. Raw match histories stay in memory.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node --v8-pool-size=1 --single-threaded-gc --test --test-concurrency=1 test/arcade.test.js
node --v8-pool-size=1 --single-threaded-gc season7/arcade/train.js 12
node --v8-pool-size=1 --single-threaded-gc season7/arcade/evolve.js
node --v8-pool-size=1 --single-threaded-gc season7/arcade/verify.js 4
```

To study the model locally, import createArcade from index.js and pass local.json, the arena side and the complete PrismArc controller in that order. game.js shows the composition. No shared dispatcher changes are necessary.

## Independent evaluation design

The initial search attempted to evolve two adversaries separately against Orrery. Each of three generations evaluated five parameter sets including the incumbent on six matched starts, both seats, for each of the Coast and Solstice parents. The four other held opponents are Facets, Northstar, Squall and Beacon. The changed delivery modes are loss, near and far. Verification uses four fresh paired starts per opponent and condition. It evaluates all three actors directly, checks the unmodified prefix and asserts equality to PrismArc whenever Arcade made no change. Uncertainty intervals use 4,000 bootstrap draws resampling starts within modes and keeping both seats together. They describe this panel only.

## Frozen outcome and adversary audit

Do not promote Arcade. On 360 fresh matched starts, both Orrery and PrismArc scored 61.11% (413 wins, 253 losses, 54 draws). Arcade reached 61.53% (416 wins, 250 losses, 54 draws). The paired gain of 0.42 percentage points had a 95% interval from zero to 0.97. Arcade switched only 11 times in 720 games. Its three additional wins all came against familiar pilots. The held subset tied at 62.50% over 432 games per controller. No decision changed on the 240 games per controller using loss, near and far delivery.

The original adversary search failed to generate behavioral diversity. All candidate terminal scores tied and a follow-up using health also tied. The Glint tracker excludes small projectiles, so its movement settings are dormant against Spread Shot. The labels EvolvedCoast and EvolvedSolstice in verification.json describe search slots only. They represent the starting configurations. Do not count these as evidence against novel evolved tactics. The follow-up rematch provides a separate negative check.

The independent replacement challenge mutates periodic aim adjustments directly on Facets and Northstar. Each parent competes against four mutations for two generations on matched starts. The script checks for distinct scoring behavior in every generation and retains the highest score against Orrery including a remaining-health term. The Arcade model remains frozen throughout. To repeat the extra checks after verify.js, run

```sh
node --v8-pool-size=1 --single-threaded-gc season7/arcade/rematch.js
node --v8-pool-size=1 --single-threaded-gc season7/arcade/challenge.js
```

Every generation of the replacement challenge produced different candidate scores. Facets selected a mutated aim and Northstar retained zero angular adjustment. On 48 new paired starts, all three policies scored 52.08% (47 wins, 43 losses, 6 draws each). This provides no evidence of a benefit on the changed opponents.

| Stage | Games | Ticks |
|---|---:|---:|
| Counterfactual training | 2,298 | 1,066,503 |
| Initial opponent search | 360 | 278,780 |
| Primary verification | 2,160 | 1,555,479 |
| Health-based follow-up and rematch | 752 | 603,922 |
| Replacement evolution and challenge | 448 | 317,772 |
| Total | 6,018 | 3,822,456 |

All measurements come from the offline simulator. Totals exclude tests and two 250-tick diagnostic probes. The repeated fixed-seed baseline test checks deterministic replay, and the evaluation checks for divergence before the decision point.
