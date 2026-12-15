# Kittiwake

## Question

When several camera frames are skipped, which future fan release will actually use the command being issued now? Drift estimates a histogram by matching recent commands to visible releases. Refraction checks projectile displacement, Tiller and Skiff learn steering, Gust learns tactical choices and Tidepool estimates a useful timing regime. Kittiwake estimates a separate ownership probability for each of the next release horizons. A single command can miss every release or persist through more than one.

## Calibration

Training uses a stationary Rapid5 build and a quiet opponent. A separate ordered transport around a full-rate camera queues delayed views and inputs. It uses the existing receiver for loss and stride. When multiple messages arrive together the newest camera and the first nonempty input survive. Markers have identical buttons and no movement. Their aim cycles over 19 distinguishable directions by command number. This is a training fixture. It sends commands through the ordinary full-rate simulation after the selected delay, so mouse offsets are applied relative to that current camera. Real evaluation always uses native ordered channels and no marked actions.

The teacher reads the later full-rate camera only for training labels. It estimates a release direction from the midpoint of the two newborn wing pellets or the single center pellet. Among commands from 2 to 16 source ticks ago, exactly one must align within 0.15 radians. Ambiguous examples and the first 60 ticks are discarded. Each candidate command gets a binary label at that release horizon. Other unobserved horizons carry zero training weight. The dataset includes releases hidden from the delayed policy by missing views.

The student's 14 inputs are interval and previous interval descriptors, running relative frequencies of observed intervals, peak gap, the estimated fan phase offset and prefix length. The phase comes from the existing public geometric calibrator. It receives no packet arrival clock, delay parameters, audit state, seat, seed or opponent label. The deterministic tree has 15 Bernoulli outputs per leaf with shrinkage to its parent. Split selection minimizes total squared error over labeled horizons. Inputs are rounded to tenths for branching. The fit used 128 calibration runs, 27,830 resolved releases and 41,941 command contexts with at least one supervised horizon. No marker or teacher data are required in the playable controller.

## Independent timing check

Ten new runs per profile, both seats, use native simulator delays. Visible releases are matched back to their markers, and candidate groups are ranked using the context available at command issue. This is top-group accuracy conditional on resolving a visible release. It need not match game performance. Tick fields in the diagnostic record the last delivered source tick, which can precede the end of the 640-step trace.

| Camera | Resolved | Tree | Drift | Fixed five ticks |
| --- | ---: | ---: | ---: | ---: |
| Burst | 1140 | 594 | 515 | 211 |
| Sampled | 2179 | 2179 | 2179 | 2179 |
| Half | 2170 | 2170 | 1440 | 0 |
| Jitter | 1089 | 570 | 531 | 236 |
| Sparse | 1065 | 484 | 418 | 194 |
| Faster | 1361 | 399 | 838 | 856 |
| Slower | 1043 | 265 | 431 | 18 |

The final three transport profiles were excluded from fitting. Performance deteriorated at the unfamiliar faster and slower input delays. Burst improved from 45.2% to 52.1%. There was no headroom on sampled releases in this diagnostic.

## Policy

For each probable release, aim candidates center the target on one barrel after compensating for camera motion and target lead. Nearby candidate pairs add midpoint choices. The policy scores every choice against both wings under each possible release with a Gaussian angular kernel scaled by distance and projectile travel time. It can favor the original aim or alternate wings. The correction keeps the original movement and fire choice. It requires evidence of light rounds, a current or recently seen rival and enough calibrated phase evidence. Continuous one-tick delivery stays with Rapid5. Other profiles can satisfy the cadence and silhouette tests even if they were not used for training.

The survey covers the 47 nonmirror field entries on burst and sampled. Each entry has two new starts, both seats. Rapid5 scored 156/28/4 W/L/D on burst and 172/13/3 sampled. A screen compared six lead and wing choices against Triplet, Twin, Machine Gun, Penta Shot, Streamliner and Gunner Trapper. Two settings advanced per mode to a panel with two fresh mutations per class. On that panel, a free wing choice with a 0.4 travel-time lead scored 73/20/3 against 71/22/3 in burst and 81/11/4 against 90/4/2 in sampled. Both settings were frozen for a separate comparison, including the weaker sampled one to measure its actual transfer. The Drift arm replaces only the tree ownership scores with Drift's mass vector. It is an ablation of this optimizer.

## Reproduction

From rikhil/ with the pinned simulator dependencies

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for step in fit diagnose game screen select confirm cost hybrid strict; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/kittiwake/$step.js
done
for variant in hybrid strict; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/kittiwake/cost.js $variant
done
node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/kittiwake/ablate.js
node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/kittiwake/report.js
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/kittiwake.test.js
```

Instantiate createKittiwake(model, side, createAgent(Rapid5, side)) each game using model.json. Native game records end in -rows.json, with adjacent seats for each start. Scores award half a point for a draw. Intervals use 4,000 paired bootstrap replicates over starts within each mode, retaining both seats together. These intervals describe the sampled mixture of opponents. Subgroup comparisons are exploratory.

## Paired duels and revisions

The first comparison uses three new Wild mutations per target class, four fresh starts each, both seats. Each timing shift has two new mutations per class and two starts. Off-target opponents include 16 field entries outside the six targets. Game limits are 1,500 ticks.

| Panel | Rapid5 W/L/D | Tree W/L/D | Drift W/L/D | Tree change from Rapid5 in points |
| --- | --- | --- | --- | ---: |
| Burst | 106/36/2 | 110/31/3 | 106/33/5 | +3.13 |
| Sampled | 135/8/1 | 134/10/0 | 141/3/0 | −1.04 |
| Five shifts | 206/31/3 | 197/39/4 | 214/24/2 | −3.54 |
| Off-target | 181/7/4 | 177/9/6 | — | −1.56 |

A superior timing diagnostic did not reliably produce a superior policy. Across the five shifts the tree lost 6.67 points against the same optimizer using Drift [−11.88, −1.46]. The original gate also changed 73 off-target games. No center game changed.

A second version, hybrid.json, requires at least two separate inbound exposures of small red disks near the rival and rejects other silhouettes. To use the tree it requires both a gap of four or five ticks and one of six ticks. It uses Drift ownership weights otherwise. On sampled delivery all gains in this version therefore belong to the new aim optimizer with Drift weights. The comparison cannot isolate the tree's causal contribution within this hybrid. Gunner Trapper was removed from the target list because it has a different silhouette and was added to the off-target panel. Panels are not directly comparable to the previous six-target mix.

Four fresh mutations of each of the five remaining classes faced the hybrid on five starts and both seats per profile. The shifts used other mutations and the off-target check used new starts. The faster profile was the largest regression, falling from 39/1/0 to 28/9/3. An additional confirmation uses strict.json, which keeps Rapid5 on burst-like deliveries until at least one four-tick gap has occurred. The sampled branch is unchanged. The stricter rule is motivated by this observed failure, so it is checked on separate starts and mutations with the same panel sizes.

| Hybrid panel | Rapid5 W/L/D | Hybrid W/L/D | Change from Rapid5 in percentage points [95% interval] |
| --- | --- | --- | --- |
| Burst | 166/30/4 | 174/22/4 | +4.00 [−0.25, +8.50] |
| Sampled | 188/10/2 | 193/6/1 | +2.25 [+0.50, +4.50] |
| Both | 354/40/6 | 367/28/5 | +3.13 [+0.88, +5.63] |
| Five shifts | 182/17/1 | 175/20/5 | −2.50 [−7.25, +2.00] |
| Off-target | 109/15/4 | 110/14/4 | +0.78 [0.00, +2.34] |

The five shifts are faster, slower, sparse, jitter and half. The second and third off-target checks contain 16 other opponents, two starts per profile and two seats on burst and sampled. These are stress samples rather than an exhaustive catalog. Median process CPU time across seven passes over 32 fixed camera traces was 68.75 μs per delivered frame for the first tree model versus 66.68 for Rapid5. On 32 new traces the hybrid took 71.03 μs versus 66.50. The same delivered frames were replayed per comparison, excluding controller construction and simulator stepping.

## Frozen candidate

The candidate for further evaluation is **strict.json**. To replay it, pass a fresh Rapid5 actor to createPlayable(side, actor) from playable.js. The controller is camera-only. The existing policy registry remains unchanged.

| Strict panel | Rapid5 W/L/D | Kittiwake W/L/D | Games changed | Change in percentage points [95% interval] |
| --- | --- | --- | ---: | --- |
| Burst | 159/35/6 | 170/27/3 | 159 | +4.75 [−0.50, +10.00] |
| Sampled | 184/14/2 | 196/2/2 | 160 | +6.00 [+2.50, +10.00] |
| Both | 343/49/8 | 366/29/5 | 319 | +5.38 [+2.13, +8.63] |
| Five shifts | 175/25/0 | 177/23/0 | 127 | +1.00 [−2.50, +4.50] |
| Off-target | 114/12/2 | 117/10/1 | 39 | +1.95 [−0.78, +5.86] |

Score increased by 4.00 points in seat zero and 6.75 in seat one. The strict policy left all 80 Streamliner cases unchanged. The overall result includes these cases. None of the 20 individual target mutations lost points on this panel, although each has just ten starts. On shifted timing the faster profile stayed unchanged, slower lost four of 40 wins, sparse gained two, half gained four and jitter stayed level. The four-tick prerequisite can fail to distinguish other untested channels. The timing shifts and off-target comparison remain inconclusive.

### Learned latency ablation and cost

On precisely the same 200 strict burst games, forcing Drift ownership weights throughout the strict controller yielded 156/37/7. Allowing the gate to choose learned weights improved the paired score by 6.00 points [+1.00, +11.25] against that ablation. This supports a contribution from learned ownership under burst delivery. The corresponding advantage over Rapid5 on burst alone remains uncertain. The sampled branch uses Drift and the new optimizer exclusively.

On 8,010 delivered frames from 32 new streams, the strict controller used 80.26 μs of median process CPU time per call versus 72.55 for Rapid5 and 77.78 for the forced Drift ablation. Median wall times were 55.29 and 50.83 μs for strict and Rapid5 respectively. Timing is host dependent.

The saved experiment ledger records 6,760 simulations and 3,614,457 ticks plus 110 native timing diagnostics with 70,244 last-source ticks summed across runs. This accounting includes the three sets of timing streams once and excludes repeated inference passes, unit tests and ten early marker smoke runs. Only head-to-head panels are evidence of duel strength. All measurements are simulator results.

The Series 07 duel ledger excludes the 128 marked calibration runs and 96 cost traces, adding 6,536 games. Inspect the [strict comparison](http://127.0.0.1:8765/studies.html?study=kittiwakemain), [timing changes](http://127.0.0.1:8765/studies.html?study=kittiwakeshift) and [sixteen other classes](http://127.0.0.1:8765/studies.html?study=kittiwakeoff) separately. The dashboard resamples layouts inside each opponent and setting. This holds each opponent’s contribution fixed and can give different intervals from the tables above.
