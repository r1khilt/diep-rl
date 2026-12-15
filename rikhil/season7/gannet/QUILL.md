# Does a larger neural controller improve Vortex?

The [larger Trim collection](../trim/README.md#expanded-training) supplied 104,061 games to every method. We changed a single decision inside Vortex, leaving the legal level-45 build, the timing of the intervention and the other specialists fixed. The most promising new choice gained 0.86 percentage points on its initial panel. **Neither replication established an improvement over Vortex.**

## Matched model comparison

The [encoder screen](http://127.0.0.1:8765/studies.html?study=trimcomponents) compared eight ensembles with the original Vortex. Each new ensemble combines two independent fits. Each game ends after a knockout or 1,500 ticks. The score credits draws at half. All nine players saw identical starts in both seats across ten settings, 1,280 games per player. Each column uses the same data and the same 16 opponents.

| Encoder | Double Q with traces | Monte Carlo | Median CPU per frame for Double Q |
| --- | ---: | ---: | ---: |
| MLP | 95.82% | 96.02% | 70.5 µs |
| Entity attention | 96.17% | 95.90% | 71.0 µs |
| GRU | 95.82% | 96.02% | 74.0 µs |
| Entity attention and GRU | 96.29% | 96.13% | 71.6 µs |

Vortex scored 95.86%. The largest improvement, 0.43 points, had a paired 95% interval of [−0.23, +1.09]. The [inference comparison](trim-cost.json) replayed 6,120 identical camera frames per pass with one warmup and seven timed passes in rotating order. It measured 75.9 µs per frame for Vortex and 71.5 for Ratio on this host. These small timing differences depend on load.

## Policy extraction

An [independent screen](http://127.0.0.1:8765/studies.html?study=trimlikelihood) using 16 new variants compared seven policies on 1,280 games each. Ratio subtracts imitation logits from advantage-weighted actor logits, a correction for the frequency of an action in the data. Limited adds a 0.1 margin before intervening. Both retain the residual entity attention and GRU. See the [implicit Q-learning study](../expectile/README.md) for the objectives and fixed thresholds.

| Policy | Wins / losses / draws | Score | Change from Vortex in points [95% interval] |
| --- | ---: | ---: | ---: |
| Vortex | 1,200 / 63 / 17 | 94.41% | Reference |
| Larger Double Q | 1,207 / 57 / 16 | 94.92% | +0.51 [−0.08, 1.13] |
| Monte Carlo | 1,198 / 60 / 22 | 94.45% | +0.04 [−0.55, 0.63] |
| IQL actor | 1,194 / 61 / 25 | 94.26% | −0.16 [−0.59, 0.31] |
| Imitation | 1,195 / 61 / 24 | 94.30% | −0.12 [−0.55, 0.31] |
| Ratio | 1,213 / 54 / 13 | 95.27% | +0.86 [0.23, 1.45] |
| Limited | 1,210 / 55 / 15 | 95.12% | +0.70 [0.12, 1.29] |

## Fresh replications

[In the first simulator](http://127.0.0.1:8765/studies.html?study=trimquill), Ratio went 2,423 / 106 / 31 against 32 new opponents. Vortex recorded 2,417 / 112 / 31. The difference fell to **+0.23 points [−0.20, +0.66]**. Sixty-one results changed. Seventeen Vortex wins became losses and 22 losses became wins. One loss became a draw, eleven draws became wins and ten wins became draws.

[In the second simulator](http://127.0.0.1:8765/studies.html?study=gannetquillnative), Ratio went 1,106 / 86 / 8 against 50 opponents. Vortex went 1,105 / 87 / 8. Five losses became wins and four wins became losses. That gives **+0.08 points [−0.42, +0.58]** by opponent. Giving each class equal weight instead produced −0.23 points [−1.00, +0.39]. The settled camera replay shares the same starts. All intervals resample paired starts within opponent and setting and hold the opponents fixed. The first screens selected the method and the intervals omit uncertainty from that selection.

## Reproduce

From `rikhil/` with the [Trim fits](../trim/README.md#expanded-training) and sibling simulator available, the reports read the committed results.

```sh
node season7/gannet/trim.js report components likelihood quill
node season7/gannet/away.js report quill Vortex Ratio
node --test --test-concurrency=1 test/quill.test.js test/trim-large.test.js
```

To run the games again, use a clean results directory.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/gannet/trim.js run components likelihood quill
node season7/gannet/away.js run quill Vortex Ratio
node season7/gannet/trim.js cost
```
