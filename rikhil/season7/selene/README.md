# Selene

**Selene scored 96.79% against the held-out mirror cohort, up from 30.36% for Vortex.** It was close to Lumen on the same starts. The movement variant was vulnerable against Lumen directly.

Selene learns which side of a Spread Shot fan to use and how far to deviate from the current line of sight. It targets regular two-tick cameras with odd observed command timing. Its input is the delivered camera plus a fresh base pilot. It does not need the opponent's name, a delay setting, the simulator clock, server observations or the underlying random seed. All results below describe local simulation.

## Diagnosis

The 70-game survey used seven training pilots in both seats at five settings. On the two mixed-input/view settings thin and longView, the original PrismArc detector never recognized a mirror in 28 games. The detector looks for a pair of launches within a narrow ring. An intervening unobserved frame can move the first visible pair beyond that ring. On sampled timing the detector recognized all 14 mirrors. Among own visible releases with a visible target, the fraction aligned within 0.17 radians of its current bearing was about 91% on sampled, 90% on lag1, 31% on lag5, 5% on thin and 8% on longView. This statistic is conditional on visible release signatures and is not a hit rate.

Selene accepts a wider 33–116 pixel ring. It requires two angular separations consistent with distinct opposing fan widths and a central disk in a 54-tick window. It checks radial agreement on each pair. The action gate also requires at least eight consecutive two-tick intervals at the start of the stream, four calibration points, an odd observed offset from three through eleven stable for four frames and a visible rival beyond 75 pixels. A break in regular cadence permanently disables the controller.

## Learning from the two wings

Each two-tick command occupies one of eight recurring slots. Four slots coincide with a first-tick launch, two cover a second-tick launch and two have no release. The slot is determined from elapsed camera ticks since the initial observation. It is independent of which odd offset the controller sees. Each releasing slot offers 13 transverse shifts between −180 and +180 pixels on either side of the fan. The same near ray can come from two different bearings. The far ray may then intersect a different part of the opposing volley.

For each recorded Vortex decision the offline scorer reconstructs where the commanded heading would have pointed from the observed later camera position. It advances both rays on the speed-five travel curve and compares them with the future delivered positions of the rival and its incoming disks. Each wing receives a smooth score for body contact, discounted by predicted earlier blockage. A second score credits interceptions of threatening incoming disks. The two outputs per candidate are the contact score alone and the contact score plus 0.75 times interception credit. These are counterfactual labels on fixed observed trajectories. They do not model how the rival would have reacted to another decision. No future frame is available to the deployed controller.

A 24–64–48–52 tanh network fits these two surfaces with a weighted squared loss and reflected training examples. Features include observed angular movement, a short lateral trend, recent damage, wall geometry and predicted crossings of the opposing volley. Training uses 48,320 decisions from six lineages. The seventh supplies 5,119 validation decisions for epoch selection. The 210 recorded games used lag1, lag3, lag5, thin and longView. The selected fifth epoch had mean squared validation error 0.0493. Predicted choices earned 0.547 on the combined validation surrogate versus 0.531 for center aiming and 0.880 for hindsight maximization. These values are not duel scores.

At play time the network directly scores the menu. It does not extrapolate a future target position. Selene keeps the original motion and firing schedule. Press is an additional movement experiment that uses the measured incoming pressure and the gap to the next estimated crossing. It commits to a side for 16 ticks. Layer applies the default Selene option on top of Lumen. Direct omits the defensive bonus at decision time, using the other output of the same network. Fixed forces one alternating wing while allowing learned transverse shifts. Straight uses the same slot rule and zero transverse shift.

## Study design

Only the 14 tank-42 policies from trainingLines() in sundial/pressure.js supplied the evolving mirror roster. Alternating entries define two disjoint seven-opponent groups, with seven even-indexed entries for development and seven odd-indexed entries for confirmation. This split puts several Bolt variants in confirmation, so group strengths can differ. The broad Lumen controller is an existing comparison and may have seen the same family elsewhere. Every test start uses both seats at a 1,500-tick cap. A surviving pair or simultaneous loss earns half a point. The paired 95% intervals draw 4,000 bootstrap replicates of layouts within setting, keeping the seats together. They are exploratory and unadjusted for multiple comparisons.

The development screen used new seeds against the seven development opponents on lag5, thin and longView. Vortex won six, lost 28 and drew eight, giving 23.81%. Straight scored 63.10%, Direct 90.48% and Press 92.86%. Both Selene and Fixed won all 42 games. The screen therefore does not establish an advantage from changing wing side. It also supplies only one layout per setting and opponent.

## Reproduction

Use a single local CPU worker in rikhil, with the pinned simulator built and a CPU PyTorch environment. Intermediate tapes and score examples go under ignored runs/s7. Run these commands in a clean checkout to keep original local measurements.

```sh
export OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
node --single-threaded --single-threaded-gc season7/selene/survey.js
node --single-threaded --single-threaded-gc season7/selene/collect.js
node --single-threaded --single-threaded-gc season7/selene/score.js
runs/s7/torch-env/bin/python season7/selene/train.py
node --single-threaded --single-threaded-gc season7/selene/run.js screen confirm duel
node --single-threaded --single-threaded-gc season7/selene/guard.js
node --single-threaded --single-threaded-gc season7/selene/cost.js
node --single-threaded season7/selene/report.js screen confirm duel
node --test --test-concurrency=1 test/selene.test.js
```

A standalone controller takes a fresh pilot per game. Use createSelene({}, side, createAgent(vortex, side)) from index.js. For the integrated factory use createAgent(equip(vortex), side). The same adapter accepts Lumen. A result row stores result, ticks, both remaining health values, eligible decisions, aim updates, movement changes and choices opposite the default wing. Transport labels are not available to the controller.

The independent scale.js manifests use five nonoverlapping seed ranges beginning at 1799600000. These are definitions for further replication. Their scheduled games are excluded from the local totals.

## Held-out mirrors

Each controller played 140 cases on 70 layouts across lag1, lag3, lag5, lag7, lag9, nearOdd, mid, thin, displaced and longView. Five settings were new to collection. Each cell has just one layout in both seats.

| Controller | Wins / losses / draws | Score | Change vs Vortex in percentage points [95% interval] |
| --- | --- | --- | --- |
| Vortex | 37 / 92 / 11 | 30.36% | Reference |
| Lumen | 132 / 5 / 3 | 95.36% | +65.00 [58.93, 71.07] |
| Selene | 135 / 4 / 1 | 96.79% | +66.43 [60.36, 72.50] |
| Layer | 133 / 6 / 1 | 95.36% | +65.00 [58.93, 71.07] |
| Press | 136 / 4 / 0 | 97.14% | +66.79 [61.07, 72.50] |

Relative to Vortex, Selene converted 88 losses and all 11 draws to wins. One win became a draw. Lumen also solved most of the same cases. Replacing Lumen's aim only when Selene activates gave the same aggregate points as Lumen. The direct comparison below tests two corrected pilots against each other.

Selene's advantage over Lumen on the same cohort was 1.43 points [−2.14, +5.36]. The large improvement over Vortex is clear on these layouts, but a gain over Lumen is uncertain.

## Direct games against Lumen

The local duel.json contains 40 games per player against Lumen on two fresh layouts per setting, both seats. The local guard.json is also a baseline replay study. These two files are independent of the identically named scale manifests.

| Controller | Wins / losses / draws | Score against Lumen |
| --- | --- | --- |
| Vortex | 1 / 37 / 2 | 5.00% |
| Selene | 20 / 15 / 5 | 56.25% |
| Layer | 20 / 12 / 8 | 60.00% |
| Press | 8 / 32 / 0 | 20.00% |

Layer had the highest local direct score, though its 3.75-point advantage over Selene had a paired interval of −5.00 to +12.50. Two starts per mode are too few to estimate that difference reliably. Press's score fell sharply despite strong results against the earlier training family. Keep its movement changes disabled. The better candidates for broader replication are Selene and Layer.

## Controls and cost

On 34 nonmirror training lines using lag7 and thin, plus seven held-out mirrors on half, sampled, nearEven, twinDelay, burst and center, neither Selene nor Press changed a single command across 51,839 delivered frames. These 220 Vortex games supplied identical cameras for replay. They cannot rule out false activations on other inputs.

A separate timing replay used 7,032 observations from 24 Vortex games. It rotated controller order, discarded one warm-up pass and measured seven passes without initialization. Median CPU time per delivered frame was 230.2 microseconds for Vortex, 238.2 for Selene, 248.2 for Press and 236.7 for Fixed. Their 95th percentile wall times were 463.4, 482.8, 497.3 and 480.2 microseconds respectively.

The local study completed 1,612 games and 831,837 simulated ticks excluding timing. This includes the 70-game survey, 210 collection games, 252 development games, 700 held-out games, 160 direct games and 220 guard recordings. It excludes any separate scale runs.

## Larger mirror and control panels

In the [six-pilot comparison](http://127.0.0.1:8765/studies.html?study=selenelargeduel), each of seven candidates played 3,360 matches. The opponents include related versions of the same pilots. Lumen scored 65.28% and Layer 58.84%. Selene scored 56.95%, well ahead of Vortex at 12.34%. Placing Selene over the stronger Lumen base did not preserve that advantage. The pressure variants scored between 53.47% and 54.17%.

The [14-setting control](http://127.0.0.1:8765/studies.html?study=seleneguard) played 2,688 games per candidate against 48 rivals. Selene reproduced every Vortex record. Layer and LayerPress reproduced every Lumen record, including final health and game length. To check both comparisons, run `node season7/selene/scale.js report duel guard`.
