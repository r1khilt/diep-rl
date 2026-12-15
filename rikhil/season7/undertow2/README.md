# Undertow 2

**Echo earned 14.35 percentage points more than Vortex** across 324 local games per controller on 162 paired starts. The paired 95% interval was +9.72 to +19.14. The extra gain over the cheaper Linear controller remains uncertain.

Undertow 2 tests whether following an off-screen Gunner Trapper improves Vortex under irregular delivery. This is an offline simulator study. All options keep the frozen Vortex build and advance the ordinary pilot on each fresh camera. The existing Undertow striker is unrelated.

## Diagnosis

In 144 development games against six mutated Gunner Trappers, Vortex lost nine. Across those nine defeats, 5.06 of 8.94 observed downward changes in normalized health occurred while the rival was off-screen. No delivered frame in the defeats showed a trap within 100 camera pixels. The survey measures health changes between received frames and cannot time individual collisions. It omits losses between the last frame and death. The result suggests studying vertical separation and intermittent visibility. It does not establish a causal effect of zoning.

Vortex already contains Surge's Rhythm timing option. That option chooses the single most probable release group and predicts the rival from its last sighting. Undertow combines many possible releases with a forecast of where the rival will be when they arrive. It requires Surge's visual Gunner Trapper signature, two observed frame gaps and at least three clock calibration points. The signature includes triangular radius-15 and circular radius-seven observations within 30 ticks. No identity, transport label, seed, server state, next frame or true health enters inference.

## Training

The collection replays unchanged Vortex against six development mutations at six starts per transport and both seats. Five opponents supply 360 training sequences (77,629 delivered frames). The sixth supplies 72 validation sequences (14,550 frames) for selecting the epoch. All six appeared in the earlier diagnosis and later screen. The confirmation pilots are different checkpoints. They share the Wild controller family.

For each observation, track.js estimates recent body velocities and up to eight incoming circles. When the body has been missing more than 128 ticks the anchor changes from its last position to the inferred origin of incoming trajectories. The model attends over 12 features per object with a query calculated from 24 camera and history features. The pooled embedding feeds a 32-unit GRU. A direct path from the original features joins the recurrent state at the readout. It predicts two residual coordinates relative to the anchor at 0, 12, 24, 36, 48 and 60 ticks.

Only the offline collector reads true positions for supervision. Labels are indexed by delivered source tick and checked against rounded visible coordinates. Training uses 18 epochs of AdamW, randomized 80-frame windows, sign reflection along either axis and masked smooth L1 loss. Visible examples have 1.75 times the weight. Validation averages the visible and hidden mean Euclidean errors at 24, 36 and 48 ticks. PyTorch runs on one CPU thread. The JavaScript forward pass has no PyTorch dependency. On a 38-frame export witness its maximum absolute error was below 0.00000024 in residual units.

| Validation, 36 ticks ahead | Anchor | Linear extrapolation | Attention and GRU |
| --- | ---: | ---: | ---: |
| Visible | 151.1 px | 99.1 px | 67.6 px |
| Off-screen | 288.8 px | 222.7 px | 152.1 px |

The mean distances in fit.json measure unclipped forecasts. The controller bounds its forecasts to the arena. The position forecast has no direct information about damage or match outcome.

## Responses

* **Vortex** is the exact exported model, loaded using the ordinary factory.
* **Linear** uses a capped velocity forecast from the last body sighting or the incoming trajectory estimate. It uses Drift's empirical timing distribution and Kittiwake's candidate optimizer over both wings with a mouse displacement correction.
* **Echo** uses the trained position predictor with the same aim optimizer. **Tree** substitutes Kittiwake's learned timing tree for the empirical timing distribution.
* **Recover** leaves aim alone. When out of view or near the vertical limit, it compares nine movement choices under drag using the learned forecast, wall distance, risk from tracked circles and the projected vertical field of view.
* **Joint** combines Echo and Recover. **Weave** adds alternating sideways motion. **Pursue** combines Linear and the recovery planner in the larger panel definitions.

The 336-game screen reused six training pilots on new seeds. Each controller played 48 games. Vortex earned 34 points, Linear 42, Echo 40.5, Tree 35, Recover 33, Joint 41 and Weave 40. These figures informed selection. All games cap at 1,500 ticks and a draw earns half a point.

## Reproduce the local study

Run from rikhil after building the pinned simulator. The local Python environment needs CPU PyTorch. Intermediate examples, raw traces and the export witness are under ignored runs/s7 and can be regenerated by the following commands. The four training scripts write only the experiment's artifacts and those scratch files. Run in a clean copy to preserve existing results.

```sh
export OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
node --single-threaded --single-threaded-gc season7/undertow2/survey.js
node --single-threaded --single-threaded-gc season7/undertow2/collect.js
node --single-threaded --single-threaded-gc season7/undertow2/encode.js
runs/s7/torch-env/bin/python season7/undertow2/train.py
node --single-threaded season7/undertow2/verify.js
node --single-threaded --single-threaded-gc season7/undertow2/run.js screen confirm unseen
node --single-threaded --single-threaded-gc season7/undertow2/hidden.js run
node --single-threaded --single-threaded-gc season7/undertow2/safety.js
node --single-threaded --single-threaded-gc season7/undertow2/cost.js
node --single-threaded season7/undertow2/report.js
node --test --test-concurrency=1 test/undertow2.test.js
```

The steps through verify.js reproduce training. To play an option without a registry change, call createUndertow2(Echo, side, createAgent) with the exported weights from scale.js and a fresh controller per game. The model imports are fixed in index.js. The shipped network is sufficient for inference.

The confirm and unseen panels use the original Gunner Trapper and eight mutations absent from the development roster. Confirmation includes burst, storm, drift and sampled. The two additional transports use distinct settings never used during fitting or selection. The mode called cloud is an arena with two ticks of input delay, four ticks of camera delay, up to two ticks of jitter, 22% loss and six-frame bursts. The mode called chop is a large arena with shapes, one tick of input delay, two ticks of camera delay, one tick of jitter, 24% loss and four-frame bursts. Both run locally. Scores use true terminal health. Stored game tuples contain result, duration, both health values, eligible decisions, off-screen decisions and aim and movement changes. Each case uses the same start and seat across arms. Paired intervals use 4,000 bootstrap replicates of layouts within transport, keeping seats together. They omit multiple-comparison corrections.

The separate scale.js exports three Polar manifests. Pursuit covers five irregular feeds with six controllers on ten opponents. Spacing covers four two-tick feeds on twelve new variants. Pressure combines nine feeds on twelve more. The three manifests specify 72,768 games. Their scheduled counts are excluded from all local results.

## Local confirmation

| Option | Wins / losses / draws | Score | Paired change vs Vortex in points (95% interval) |
| --- | --- | --- | --- |
| Vortex | 149 / 65 / 2 | 69.44% | Reference |
| Linear | 172 / 43 / 1 | 79.86% | +10.42 [+4.17, +16.44] |
| Echo | 177 / 35 / 4 | 82.87% | +13.43 [+7.18, +19.21] |
| Joint | 156 / 60 / 0 | 72.22% | +2.78 [−4.17, +9.03] |

Echo reversed 40 losses and turned three more into draws. Thirteen wins became losses. It scored more points than Vortex on eight of nine opposing pilots, including 19 versus 18 on the original Gunner Trapper in 24 games. Its gains by delivery mode were four points on burst, nine on drift, seven on sampled and nine on storm, each from 54 games. Joint reduced the number of off-screen decisions but scored worse than Echo. More visible frames alone did not predict stronger play.

## New transport conditions

The same frozen controllers then played 108 cases each on chop and cloud. Echo scored 92 wins, 13 losses and three draws for 86.57%. Vortex scored 73 wins, 29 losses and six draws for 70.37%. The paired difference was +16.20 points [+9.26, +23.61]. Linear gained 12.50 points and Joint gained 11.11 points. Both panels used the same nine opponents with separate starts. This tests transfer to new timing settings within a family of related simulator pilots.

## What improved?

Across the two independent local panels together, Echo gained 14.35 points [9.72, 19.14] over Vortex and 8.80 points [4.48, 12.96] over Joint. The improvement over Linear was smaller at 3.24 points [−0.93, 7.41]. Both aim controllers predict many possible releases and account for camera motion, so it would be misleading to credit the entire improvement to the neural network.

After inspecting the initial gains, we reran the 216 confirmation cases with a gate that permits Echo to change aim only while the body is hidden. This scored 81.48%, up 12.04 points [6.71, 17.59] over Vortex. Full Echo improved on this restricted variant by just 1.39 points [−3.70, 6.48]. Much of the improvement survives while leaving every visible-body decision to Vortex. The larger comparisons can establish whether the cheaper Linear option is preferable.

## Runtime and scope

The guard recorded 96 Vortex games. It covered twelve other classes on three feeds and Gunner Trapper on four regular full-rate settings. Replaying the five scaled variants on the same 22,547 observations produced zero changes to aim, movement or fire. This is a check on the specific recorded set. Classification errors remain possible elsewhere.

A separate timing run used 5,042 observations from 24 Gunner Trapper games. It excluded initialization, discarded a warm-up round and rotated controller order over seven measured rounds.

| Option | Median CPU µs/frame | 95th percentile wall µs/frame |
| --- | ---: | ---: |
| Vortex | 41.2 | 69.5 |
| Linear | 50.3 | 78.4 |
| Echo | 63.5 | 103.1 |
| Joint | 64.1 | 99.8 |
| Pursue | 53.2 | 89.2 |
| Weave | 63.8 | 100.9 |

The local study accounts for 2,520 completed games and 1,139,980 simulated ticks excluding the timing run. Guard replays do not multiply this count. Echo is the best local candidate for this matchup. The evidence does not establish that it improves the whole field or transfers to a live server.
