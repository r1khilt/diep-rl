# Monsoon · aiming under delayed control

**Exact is the simpler choice on delayed two-tick feeds.** It infers which two source ticks a command is likely to cover. Monsoon adds two forecasts of target motion and compensates for the bot's own movement. Both are available in the [offline arena](http://127.0.0.1:8090/). Each room delays only the bot by five input ticks and samples its camera every two ticks. A game tick is 40 ms. The paired evaluations below apply the same feed settings to both players.

In the dashboard, **Locked** is the deployed Monsoon. All three controllers share the speed-five Vortex build, the Halo tracking change and Early's late movement rule. A controller receives only its own rounded, delivered frames and the map side. No label for the opponent, seat, lag, build of the opponent or layout enters the model.

## Results

| Condition | Games per actor | Cirrus | Exact | Monsoon | Monsoon minus Exact in points, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Small screen](http://127.0.0.1:8765/studies.html?study=monsoonfirst) | 80 | 71.25% | 88.13% | 95.63% | +7.50 [+0.63, +14.38] |
| [16 changed opponents](http://127.0.0.1:8765/studies.html?study=monsoontransfer) | 640 | 79.77% | 98.05% | 98.44% | +0.39 [−0.86, +1.72] |
| [Four different classes](http://127.0.0.1:8765/studies.html?study=monsoonoutside) | 640 | 79.61% | 81.95% | 82.19% | +0.23 [0.00, +0.55] |
| [Fixed pilots](http://127.0.0.1:8765/studies.html?study=monsoonreplay) | 120 | 56.25% | 95.00% | 94.17% | −0.83 [−5.83, +4.17] |
| [Control](http://127.0.0.1:8765/studies.html?study=monsooncontrol) | 192 | 90.36% | 90.36% | 90.36% | 0.00 [0.00, 0.00] |

Draws count for half. Each interval resamples whole two-seat starts within each fixed opponent and condition. Both transfer panels use five combinations of input and view delay, with a total of one, five, seven, seven or nine ticks. The first has four new variants each of Twin, Triplet, Machine Gun and Penta Shot. The other has four variants each of Twin Flank, Flank Guard, Triple Twin and Sprayer. The fixed pilots are Twin, Triplet and Penta Shot on odd input delays. These are distinct development panels. Their results do not establish a universal win rate.

Against the first 16 variants, Monsoon improved 13 results over Exact and regressed on 10. On the four different classes it changed just two outcomes. On the control, all seven policies reproduced the same final health, duration and result for every start and seat. **Timing accounts for most of the measured gain.** This comparison combines forecast and displacement correction. [factorial.js](factorial.js) specifies the follow-up that separates those two effects.

### Matched ablation

The [first factorial trial](http://127.0.0.1:8765/studies.html?study=monsoonmatched) holds the inferred timing rule fixed and changes the predictor and self-motion correction. All six variants and Cirrus faced the same 480 games across 12 changed opponents, five odd delays and both seats.

| Forecast | No displacement correction | With displacement correction |
| --- | ---: | ---: |
| Original constant velocity | Exact 94.58% | Adjust 97.29% |
| Two frames | Brief 97.29% | AdjustBrief 96.88% |
| Longer history | Learned 96.67% | Locked 96.77% |

Cirrus scored 73.65%. Adjust gained 2.71 points [0.94, 4.48] against Exact. Learned also improved by 2.08 points [0.21, 3.96] against Exact. Combining the two in Locked gave −0.52 points [−2.19, +1.15] compared with Adjust. These variants address overlapping errors. The longer history reduced prediction error in the camera dataset, yet it has no clear game advantage over the shorter model here.

Use `node season7/monsoon/factorial.js report matched` to check the stored results or substitute `run` for `report` to generate them in a clean checkout.

On [4,860 identical delivered frames](cost.json) across 20 streams, median CPU time per frame was 102.1 µs for Cirrus, 101.4 µs for Exact and 117.3 µs for Monsoon. The corresponding 95th-percentile wall times were 221.5, 226.4 and 249.4 µs. Seven rounds excluded controller construction and simulation. Small differences vary with host load.

## What the policies learn

The clock observes nearby releases and timestamps. A stable, odd inferred offset between 3 and 11 permits a correction on relevant two-tick feeds. Cirrus uses a distribution over possible times for the longer offsets. Exact puts equal weight on the two consecutive times covered by the inferred command. The clock can be wrong. The name describes the weighting rule.

The [camera dataset](manifest.json) contains 896 simulated games and 253,004 delivered frames. Training uses only the 640 training games. After warmup and visibility checks there are 142,939 supervised observations. Each 43-value input describes positions, wall proximity and relative motion over seven past lags from 2 to 38 ticks. The model predicts average velocity along and across the current bearing at 11 future horizons. During training, later visible positions provide labels. A masked Huber loss excludes occluded labels and averages within each example. The first 128-game diagnostic changes the delivery settings and opponents. The second 128-game diagnostic changes the opponent classes as well.

The two-frame and full-history experiments use identical 48-by-48 tanh networks, 5,542 parameters per model, two initializations, the same minibatches and 14 epochs. The shorter model zeros every history term after the latest velocity. The training code reflects histories and targets together. At 24 ticks on the four changed classes, mean absolute lateral error was 64.51 camera units with constant velocity, 55.32 using two frames and 50.92 using the longer history. The score table shows why prediction error alone is insufficient for policy selection. The JavaScript implementation checks 52 saved PyTorch outputs with maximum absolute error below 0.000001.

## Replay and train

From `rikhil/` with the pinned simulator, the first command demonstrates a 6.72-second win against Twin. Exact wins the same start after 6.04 seconds. Cirrus loses after 8.8 seconds. In the second example Monsoon wins in 6.92 seconds where both Exact and Cirrus lose. These examples were selected after evaluating the complete panel.

```sh
npm run duel -- 1794200036 Twin lag7 0 60 Monsoon
npm run duel -- 1794200008 PentaShot lag1 1 60 Monsoon
node season7/monsoon/experiment.js verify
node season7/monsoon/experiment.js report first transfer outside control replay
node --test --test-concurrency=1 test/monsoon.test.js
```

For a fresh fit use CPU PyTorch and NumPy in a clean checkout. The binary dataset stays in the local runs directory. Regenerating the model overwrites the fitted archive. Hold the software versions and host platform fixed for a bitwise comparison.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/monsoon/collect.js run val train fresh
node season7/monsoon/collect.js manifest
node season7/monsoon/features.js
python3 -B season7/monsoon/test_train.py
python3 -B season7/monsoon/train.py
node season7/monsoon/experiment.js verify
node season7/monsoon/experiment.js run first transfer outside control replay
node season7/monsoon/experiment.js cost
```

## Repeating the odd-delay trial

Against [16 further variants](http://127.0.0.1:8765/studies.html?study=monsoonrepeat), Monsoon won 756 and lost 44 in 800 games. Exact won 735, lost 58 and drew seven. Cirrus won 571, lost 217 and drew twelve. The scores were 94.50%, 92.31% and 72.13%. The 2.19-point gain over Exact [0.19, 4.19] includes both the motion model and the self-motion correction. Monsoon changed 45 losses into wins and 30 wins into losses. The factorial trial above shows why the improvement cannot be assigned to the network alone.

Each new variant was played in both seats on five starts per input delay at one, three, five, seven and nine ticks. The 95% interval resamples paired starts within each variant and delay. Run `node season7/monsoon/experiment.js report repeat` for all seven arms.

## Longer delays and mixed timing

On [longer delays](http://127.0.0.1:8765/studies.html?study=monsoonlonglag) with 2,048 games per candidate, AdjustBrief scored 86.72% and Adjust scored 86.40%. Locked scored 85.79% and Exact 85.86%. The comparison includes lag7, lag9, displaced and longView.

On [ten settings](http://127.0.0.1:8765/studies.html?study=monsooncompound) with 4,800 games each, Locked scored 90.61% and Adjust scored 90.29%. AdjustBrief scored 90.27%, Exact 89.51% and Cirrus 78.99%. The leading forecast depends on the mix of delays. Use `node season7/monsoon/factorial.js report longlag compound` to compare the records.
