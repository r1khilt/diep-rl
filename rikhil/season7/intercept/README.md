# Intercept

Intercept is a supervised aim correction for Breakwater SafeStill. It learns where a visible Spread Shot rival is likely to move before contact. It uses the original movement, firing decisions and build. The correction reads delivered camera geometry, pilot aim and public map size. It receives no opponent identity, scenario, seed, simulator audit or health target. The frozen SafeStill underneath continues to run normally.

## Forecast

A causal release clock matches recently visible pairs of own projectiles to known 16- and 17-tick launch patterns. The correction waits 64 ticks, needs uninterrupted full-rate tracking and a recognizable rival fan, and considers only estimated launch ticks at 145–900 pixels. After dropped frames the ordinary camera gate disables intervention. A preliminary recorder with a 525-pixel cutoff missed most long exchanges. The final recipe extends the arrival estimate out to 48 ticks.

At each opportunity, the actor estimates the rival's future position under drag and projects travel from the next launch location. It records 36 signed or reflection-invariant quantities, including motion over 3, 6, 12 and 24 ticks, recent acceleration, walls, visible side pressure and five lanes of predicted projectile pressure. The feature vector is quantized before both training and inference. Only later observations supply the transverse error relative to the original coasting prediction. Losing camera recognition cancels pending labels. This censors evasions that leave view and contacts near episode termination.

A 36 → 48 → 32 → 17 tanh network learns categorical probabilities of signed displacement. Bin spacing increases with arrival time. Reflected inputs share the same network, with the probability order reversed before combining logits. A single temperature calibrated on separate starts adjusts confidence. Training uses cross-entropy with 1% smoothing, AdamW and a cosine learning-rate schedule. Whole 16-start blocks cover all four training rivals and modes. In every eight blocks, five fit weights, one selects an epoch, one calibrates temperature and one measures forecast quality. Both seats of each start stay together.

The online controller scores SafeStill's original bearing and 13 lateral offsets. Each bearing integrates a smooth disk-overlap score over all 17 bins. A visible projectile forecast discounts paths blocked before contact and credits defensive interceptions. The inherited screen forecast ends at 23 ticks even when the predicted crossing is later. The Coast comparison uses the same scorer and timing with all probability on zero residual. This isolates the learned forecast from changes to the firing clock and defensive scoring.

Forecast diagnostics use a geometric proxy. They compare transverse offsets on the original pilot's trajectories, ignoring longitudinal error, scatter, blocking and the rival's possible response to a changed aim. The pilot's raw bearing can intentionally favor defense. Actual paired duels are the performance test.

## Pilot reproduction

From `rikhil/` with Node 26.5.0, Python, NumPy and CPU PyTorch installed, run

```sh
node season7/intercept/config.js pilot
S4_MAX_WORKERS=3 node season7/intercept/shard.js intercept-pilot runs/s7/intercept-pilot-in.json 0 128
runs/s7/torch-env/bin/python season7/intercept/fit.py intercept-fit runs/s7/intercept-pilot-in.json runs/s7/intercept-pilot.json
node season7/intercept/evaluate.js intercept-confirm runs/s7/intercept-pilot-in.json runs/s7/intercept-fit.json 1188000000 2
S4_MAX_WORKERS=3 node season7/intercept/evaluate.js intercept-confirm runs/s7/intercept-confirm-in.json
node season7/intercept/cost.js intercept-cost runs/s7/intercept-confirm-in.json
node season7/intercept/report.js local runs/s7/intercept-pilot-in.json runs/s7/intercept-fit.json runs/s7/intercept-confirm.json runs/s7/intercept-cost.json
node --test --test-concurrency=1 test/intercept.test.js
```

A data-only smoke check uses `config.js smoke` and `shard.js intercept-smoke runs/s7/intercept-smoke-in.json 0 8`. Training requires at least one full cycle of 128 starts. The [model](local.json) contains the frozen pilot plus the learned network. The [pilot report](pilot.json) includes the network parity example, measured timings, paired returns in schedule order, and transition counts from SafeStill wins, draws and losses to each controller's wins, draws and losses.

## Scaling

Generate `node season7/intercept/config.js full` once on the coordinator. The JSON includes every needed policy. A 512-start shard on a dedicated CPU worker uses

```sh
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/intercept/shard.js intercept-s00 runs/s7/intercept-full-in.json 0 512
```

Repeat independently with a distinct name and offsets 512, 1024 and so on through 24064. The scheduled cloud plan instead partitions the identical 24,576 starts into 16 shards of 1,536 starts, named `intercept-s00` through `intercept-s15`. For shard index i use offset 1,536 × i and count 1,536. The last offset is 23,040. Both layouts give 49,152 games at 960 ticks maximum. They are alternative partitions and cannot be combined. Each camera example takes 46 bytes before base64 encoding. A contiguous completed prefix is sufficient. Ensure the input paths include only the intended complete shards.

```sh
runs/s7/torch-env/bin/python season7/intercept/fit.py intercept-full-fit runs/s7/intercept-full-in.json runs/s7/intercept-s[0-9][0-9].json --epochs 12 --batch 4096 --threads 2
node season7/intercept/evaluate.js intercept-full-check runs/s7/intercept-full-in.json runs/s7/intercept-full-fit.json 1188500000 32
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/intercept/evaluate.js intercept-full-check runs/s7/intercept-full-check-in.json
node season7/intercept/report.js intercept-full-summary runs/s7/intercept-full-in.json runs/s7/intercept-full-fit.json runs/s7/intercept-full-check.json
```

The example full confirmation uses 32 starts per rival and mode, or 6,144 games total. Use a new, non-overlapping block of 32 seeds per repetition for each independent confirmation. Evaluation pairs SafeStill, Coast and Intercept on identical starts in both seats. Differences are paired 95% bootstrap intervals with 4,000 resamples of starts within modes. The held rivals are Flow, Current, Shadow and Squall. These four were excluded from the motion data. The modes are standard, perturbed physics, arena and open.

## Pilot results

The revised collection ran 256 games for 172,010 ticks. From 37,808 eligible observations, 31,603 matured before tracking or the game ended. Of those, 18,784 trained the model, 4,518 selected epoch 17, 4,831 set the temperature to 1.125 and 3,470 tested it. The 3,470 observations came from just 16 starts and are correlated.

| Forecast on reserved camera labels | Negative log likelihood | Brier score | Top-class calibration error |
| --- | ---: | ---: | ---: |
| Marginal training histogram | 2.540 | 0.916 | 0.17% |
| Network before temperature scaling | 2.339 | 0.891 | 3.25% |
| Calibrated network | 2.333 | 0.889 | 1.99% |

The network's pure geometric choice put 65.36% of projected paths within the modeled contact radius, versus 50.46% for coasting and 42.74% for SafeStill's original aim. Mean absolute transverse misses were 41.5, 51.1 and 70.0 pixels respectively.

### Separate game confirmation

All three policies played both seats of the same 64 fresh starts, 384 games and 388,544 ticks in total. A win earns one point and a draw earns half.

| Actor | Wins / losses / draws | Points | SafeStill and Tidal rivals | Four excluded rivals | Altered physics | Open |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| SafeStill | 64 / 29 / 35 | 63.67% | 54.69% | 65.63% | 54.69% | 73.44% |
| Coast | 71 / 42 / 15 | 61.33% | 39.06% | 64.06% | 75.00% | 45.31% |
| Intercept | 92 / 16 / 20 | 79.69% | 81.25% | 75.78% | 70.31% | 68.75% |

Intercept gained 16.02 percentage points over SafeStill, with a paired 95% interval from +8.20 to +23.44, and 18.36 points over Coast, from +9.77 to +27.34. It turned 23 of SafeStill's draws and 18 of its losses into wins. Six SafeStill wins became losses. Against SafeStill itself it won 12 and lost 4. The combined SafeStill and Tidal subset gained 26.56 points, from +17.19 to +35.94. The excluded-rival gain of 10.16 points had an interval from −1.56 to +21.88. Altered physics improved by 15.63 points over SafeStill, with an interval from −1.56 to +31.25. Open games declined by 4.69 points, from −18.75 to +9.38. These small subset comparisons are exploratory.

Intercept changed 23,803 of its 126,329 commands. On 6,400 common SafeStill frames replayed six times on a local Mac, median run CPU time was 59.6 microseconds per frame for SafeStill, 74.4 for Coast and 78.3 for Intercept. The measured Intercept wall-time median was 75.4 microseconds, p95 was 152.2 and p99 was 4,040.5. Cost includes tracking, control and timer overhead. The replay took place on a shared machine. These figures describe the offline pilot only.

### Additional controls

The separate ablation uses exactly the same starts as the confirmation. Linear holds the observed two-dimensional velocity constant until the estimated crossing. Protected uses the same extrapolation plus the ordinary blocking, defense and offset selection. Both preserve timing, movement and the pilot's selected wing orientation. As a harness check the custom runner also plays every Coast game and rejects a difference in start, seat, result, remaining health, timeout or duration.

```sh
node season7/intercept/ablate.js intercept-linear runs/s7/intercept-confirm-in.json runs/s7/intercept-confirm.json
```

All 128 Coast replays matched. Direct linear lead scored 25 wins, 83 losses and 20 draws for 27.34%. Protected linear lead scored 20 wins, 88 losses and 20 draws for 23.44%. The paired gains for Intercept were 52.34 points, interval +44.92 to +59.38, and 56.25 points, interval +47.66 to +64.45, respectively. Both controls project the entire current velocity without clipping at walls or modeling turns and drag. Coast is the stronger simple comparison. These controls reuse the 64 starts above, so they add no independent starts.

### Exploratory training variant

The open-map pilot result motivated a separate experiment. [robust.py](robust.py) keeps the architecture, inference inputs and start splits unchanged. It combines ordinary sample weighting with equal emphasis on eight cells, four training modes by short or long flight time. Long means at least 30 ticks. Influence is capped at three before normalization. It adds a ranked probability score and a soft contact-probability error across all 13 offsets to the categorical loss. It chooses the best validation objective and then recalibrates on the dedicated calibration starts. Mode membership is used only during fitting. This is a follow-up hypothesis on the same pilot data.

To fit the variant and prepare a fresh four-way comparison, run

```sh
runs/s7/torch-env/bin/python -B season7/intercept/robust.py intercept-robust runs/s7/intercept-pilot-in.json runs/s7/intercept-pilot.json
node season7/intercept/challenge.js intercept-challenge runs/s7/intercept-pilot-in.json runs/s7/intercept-fit.json runs/s7/intercept-robust.json 1189700000 16
```

The optional comparison runs 4,096 games including SafeStill, Coast and both networks. Compare the two learned actors directly using the final report.

```sh
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/intercept/evaluate.js intercept-challenge runs/s7/intercept-challenge-in.json
node season7/intercept/challenge.js intercept-challenge-report runs/s7/intercept-challenge-in.json runs/s7/intercept-challenge.json
```


The variant selected epoch 17 and a temperature of 1.10. On the reused forecast split its negative log likelihood improved slightly from 2.333 to 2.326 and its Brier score went from 0.8895 to 0.8888. Its top-class calibration error rose from 1.99% to 2.78% and geometric overlap slipped from 65.36% to 65.07%. These mixed diagnostics give no reason to replace the original pilot. The [four-way follow-up](../focus/README.md) subsequently found a 0.05 point difference over 1,024 games per actor. The [additional report](additional.json) retains linear returns and variant diagnostics. Rebuild it after the pilot, linear comparison and variant fit with `node season7/intercept/extra.js`.

## Independent repeat on 1,024 fresh starts

The original trained actor was frozen before the larger comparison.
It faced eight Spread Shot opponents under four conditions, with 32 starts per
opponent and condition and both seats. Across the three controllers this was
6,144 games and 6,141,160 ticks. We resampled whole starts within each
condition 4,000 times. The 95% intervals condition on the trained model and
chosen opponents. They do not measure training variation.

| Controller | Wins | Losses | Draws | Score |
| --- | ---: | ---: | ---: | ---: |
| SafeStill | 978 | 526 | 544 | 61.04% |
| Coast | 1,074 | 794 | 180 | 56.84% |
| Intercept | 1,522 | 204 | 322 | 82.18% |

Intercept gained **21.14 points** over SafeStill [19.14, 23.27] and
25.34 over Coast [23.02, 27.78]. Against the four opponents excluded
from the motion data it gained 19.48 [16.50, 22.36] over SafeStill.
The gains by mode were 18.65 for center, 17.09 for off-center, 13.28 for
open and 35.55 for altered physics. The open decline seen in the tiny
pilot did not repeat. Of 526 SafeStill losses, 361 became wins. Of 978
wins, 76 became losses. This is a targeted simulator result against one
tank class. The development board and the reserved final are separate.

After reproducing the pilot, run

```sh
node season7/intercept/evaluate.js intercept-replica runs/s7/intercept-pilot-in.json runs/s7/intercept-fit.json 1188200000 32
S4_MAX_WORKERS=8 node season7/intercept/evaluate.js intercept-replica runs/s7/intercept-replica-in.json
node season7/intercept/replication.js
node --test test/intercept-replication.test.js
```

The [public record](../../dashboard/s7-intercept.json) stores every outcome
and duration. The [paired replays](../../dashboard/s7-paired.json) take
the median combined duration for a recovery, a resolved draw and a
regression in the selected matchups. We checked the six trajectories
against the stored game data. No training or evaluation uses those clips.
