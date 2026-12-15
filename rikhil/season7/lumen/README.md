# Lumen

Lumen extends [Auriga](../auriga/README.md) to a broader range of visible opponents on a regular two-tick camera. It improved the most when the camera and action queues together introduced an odd offset. The local arena offers **Lumen 5** and **Auriga 5** on matching two-tick cameras with five ticks of bot input delay. **Lumen** and **Auriga** use the normal feed.

## Results with delayed observations

[Ten odd-delay settings](http://127.0.0.1:8765/studies.html?study=lumenrivals) provided a larger replication on 48 evolving opponents with five starts per cell and both seats. Each pilot played 4,800 games. Lumen scored 88.70% versus Auriga at 41.65%. The gain of 47.05 points had a whole-opponent interval of [39.91, 53.57]. Straight, the timing correction with a linear forecast, scored 88.41%. Most of this improvement comes from the timing rule. Run `node season7/lumen/recipe.js report rivals` and `node season7/lumen/audit.js report rivals` to verify.

The first two comparisons cover the same four profiles on different layouts. Each policy plays 48 opponents, four profiles, two starts and both seats. The game limit is 1,500 ticks. All opponents come from development, including 48 evolving lines from [epoch two](../cohort/README.md). The two rosters are distinct studies. There are no public-server results here.

| Opponents | Auriga W/L/D | Lumen W/L/D | Auriga score | Lumen score | Gain in points, 95% interval |
|---|---:|---:|---:|---:|---:|
| [Evolving](http://127.0.0.1:8765/studies.html?study=lumenpreview) | 263/443/62 | 681/73/14 | 38.28% | 89.58% | +51.30 [43.16, 58.79] |
| [Fixed classes](http://127.0.0.1:8765/studies.html?study=lumenbroader) | 541/210/17 | 727/40/1 | 71.55% | 94.73% | +23.18 [15.36, 31.12] |

A draw counts for half a win. [The audit](audit.js) draws 10,000 bootstrap samples of 48 whole opponents with replacement. This preserves all four profiles, starts and seats for each selected rival. The dashboard resamples paired starts separately inside each fixed cell, which gives a narrower interval with just two starts per cell. Related lineages can still be correlated. Neither interval measures uncertainty about real gameplay.

Lumen gained against 39 evolving opponents and tied nine. Against the fixed classes it gained against 25, tied 22 and lost ground against one. The two seats against evolving opponents gained 52.86 and 49.74 percentage points.

| Delivery profile | Observation delay | Input delay | Auriga vs evolving | Lumen vs evolving |
|---|---:|---:|---:|---:|
| nearOdd | 1 | 0 | 61.46% | 91.93% |
| lag5 | 0 | 5 | 41.15% | 89.84% |
| thin | 2 | 5 | 23.96% | 89.58% |
| longView | 7 | 2 | 26.56% | 86.98% |

## Mechanism and controls

The earlier timing correction was limited to a narrow set of visible silhouettes. [Lumen](index.js) looks for stable evidence of its own release pattern in successive frames. It waits at least 36 source ticks, requires four calibration points and six consecutive readings of the same odd offset from 3 through 11, and needs a body seen in the past 18 ticks. A gap other than two permanently disables its extra correction. The pre-existing narrow route stays with the pilot. No opponent identifier, build of the opponent, delay setting, true position or future observation enters the controller.

With a reliable estimate, Lumen chooses a bearing for the two release times the command could influence. It predicts displacement with the two frozen long-history [Monsoon](../monsoon/README.md) networks and corrects for the player's own motion while the command travels. Lumen leaves movement and firing decisions to Auriga.

The initial 12-class screen measured 34.72% for Adjust, 80.56% for Wide with the broader timing rule and a linear forecast, and 82.29% for Motion with the learned forecast. The second screen gave 34.72%, 91.32% and 87.15%. On four familiar mirrors Auriga scored 39.58%, Straight with linear correction scored 95.83%, and Lumen scored 99.31% with 71 wins and one draw. These small screens point to timing as the main advance. The advantage of learned prediction over a linear correction remains uncertain.

Median CPU time over seven passes through the same 6,895 delivered frames was 77.8 microseconds for Vortex, 93.1 for Auriga, 95.3 for Straight and 100.5 for Lumen. Lumen's wall-clock 95th percentile was 367 microseconds. [Run details](cost.json) include the 30 input streams and model timings. This measures off-policy execution on the development Mac.

## Reproduction

Run from `rikhil/` using Node 26.5. The first command replays a Hunter game that Lumen won in 5.2 seconds. Change the last argument to Auriga for the paired comparison.

```sh
npm run duel -- 1799000024 Hunter lag7 0 60 Lumen
node season7/lumen/recipe.js report first adjust peers preview broader
node season7/lumen/audit.js report preview broader
node season7/lumen/audit.js cost
node --test --test-concurrency=1 test/lumen.test.js
```

From a fresh run directory use `S4_MAX_WORKERS=1 node season7/lumen/recipe.js run first adjust peers preview broader`. The [playable loader](playable.js) reconstructs the deployed policies from Vortex and the fitted Monsoon and Swash archives. It requires no training league or evaluation records.
