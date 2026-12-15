# Sync

[Controlled timing tests](../stress.md) exposed a sharp loss of accuracy against Citadel and Rocketeer at four ticks of fixed delay. Sync adds an optional aiming correction to Quest. Set `transfer.latency` to the contents of [local.json](local.json). Omitting the key leaves the existing controller in place.

## How it works

1. Record the most recent 11 commanded world targets in screen units using the public grid offsets. Use the existing Phase pellet classifier to identify a friendly center pellet or a symmetric pair of wings. The angular separation of a pair identifies its group.
2. Estimate the start of the 16-tick firing cycle by counting back from each group. Favor center sightings. The first observed cycle supplies an initial estimate of command-to-visible-pellet time. On irregularly spaced observations, compare recent aim directions to the visible firing axis. Matching elapsed times receive votes that fade with new observations. This measures time to a visible emission, including the simulator's usual two ticks.
3. Keep the wrapped command on a clean first center sighting at tick two with regular sampling. Require evidence of a longer delay or irregular delivery. Only correct firing when a body is visible alongside recent evidence of a square rival with round minions or large round hazards. A missing or misclassified pair can delay or misalign this estimate.
4. Extrapolate the rival's position to account for the estimated delay and flight time. Aim a barrel of the next likely pair at that point. Prefer the side that exposes a minion to the other barrel. The selected variant keeps the original movement and omits a separate own-velocity adjustment. The screen also tested projected orbit, direct pursuit, shifted phases and more aggressive lead.

The controller observes only the rounded frame, its own build and public map side. It gets no profile, match seed, seat, opponent label or server time. A repeated frame reuses the cached action.

## Results

Development began with four standard starts in both seats and ten variants. On 12 additional starts across both maps and both seats, the selected `Slow` variant won 80 of 96 against Citadel and Rocketeer in each of the fixed and combined conditions. Quest won 25 and 46 respectively. The selected settings are now named Sync.

A fresh paired check used ten starts per map against each of those two opponents, both seats and a 1,500-tick cap. The columns show wins, losses and draws. The change in points awards half a point to a draw. Uncertainty is one paired standard error across seeds.

| Timing | Quest | Sync | Change in points |
| --- | ---: | ---: | ---: |
| Clean | 77 / 3 / 0 | 77 / 3 / 0 | 0 |
| View delay 2 | 75 / 5 / 0 | 75 / 5 / 0 | 0 |
| Fixed 2 each way | 25 / 55 / 0 | 75 / 5 / 0 | +62.5 ± 5.9 pp |
| Fixed with jitter and burst loss | 37 / 43 / 0 | 70 / 9 / 1 | +41.9 ± 4.0 pp |

All 160 control pairs matched on final health, result, length and timing counts. The delayed groups had 84 better outcomes and none worse. The replay tests check individual clean commands for an opening against each legal class, plus two-tick controls and shifted frame origins. These checks cover a limited set of starts. The results alone do not establish broader competitive performance.

## Reproduce

Run from `rikhil`.

```sh
export S4_MAX_WORKERS=2
node --test --test-concurrency=2 season7/transfer/latency/latency.test.js season7/transfer/stress.test.js test/transfer.test.js
node season7/transfer/latency/recipe.js transfer7-latency-in screen 958000000 4
node season7/transfer/stress-run.js transfer7-latency runs/s7/transfer7-latency-in.json
node season7/transfer/latency/recipe.js transfer7-select-in select 958100000 12
node season7/transfer/stress-run.js transfer7-select runs/s7/transfer7-select-in.json
node season7/transfer/latency/recipe.js transfer7-sync-check-in check 958300000 10
node season7/transfer/stress-run.js transfer7-sync-check runs/s7/transfer7-sync-check-in.json
node season7/transfer/stress-report.js runs/s7/transfer7-sync-check.json
```

A separate six-opponent recipe generates 24,576 games across eight timing conditions with 64 starts. The following commands define this larger panel.

```sh
node season7/transfer/latency/recipe.js transfer7-pulse-cloud-in cloud 959000000 64
node season7/transfer/stress-run.js transfer7-pulse-cloud runs/s7/transfer7-pulse-cloud-in.json
node season7/transfer/stress-report.js runs/s7/transfer7-pulse-cloud.json
```
