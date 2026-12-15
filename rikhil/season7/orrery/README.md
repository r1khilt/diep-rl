# Orrery

[Play the frozen bot](http://127.0.0.1:8090/) or [inspect rematches](http://127.0.0.1:8765/series7.html#orrery).
Orrery combines [Sextant GRU](../sextant/README.md), a check for a narrow
stream of visible shots, [Bramble](../bramble/README.md) and
[Leeward](../leeward/README.md). Its level-45 Spread Shot build remains
0/2/3/7/7/7/7/0. The [policy](../../models/orrery.json) sees only the
delivered camera frames and the public map size.

## Repairing the mirror

The GRU rarely won against Equinox. The problem began before the neural
network made its first decision. The visual trigger for Sprayer also fired
on the small and large shots in Spread Shot's fan. A single misclassification
could change the rest of the game.

The new [filter](pattern.js) measures offsets from the visible rival.
Two separated small shots at similar radii suggest a fan and veto the
Sprayer response. An isolated small shot needs to be slightly ahead of a
nearby large shot. Once the camera loses the body, the detector can keep
a prior positive observation but cannot infer a new one.

Both detectors observed the same unmodified Equinox openings for up to
320 ticks. They never controlled those games. These are recognition
counts, separate from win rates.

| Study | Spread Shot false triggers | Sprayer detected |
| --- | ---: | ---: |
| Initial audit, original | 1,379 / 1,400 | 1,391 / 1,400 |
| Initial audit, fan veto and nearby pair | 12 / 1,400 | 1,391 / 1,400 |
| Fresh audit, original | 1,641 / 1,680 | 1,664 / 1,680 |
| Fresh audit, also require the offset | 1 / 1,680 | 1,664 / 1,680 |

The audits cover 14 layout and delivery conditions. The second uses
fresh layouts, five new Sprayer variants and a changed Spread Shot pool.
Equinox appears in both. The results do not establish perfect recognition.

## From components to combined play

The first [factorial comparison](ablation.json) on eight pilots ran 2,048
games. Bramble gained 10.55 points [8.20, 12.89] against the two trap
classes. Turnstile lost 0.98 [−4.30, 2.34] against Twin and Triplet.
All 512 combined outcomes, final health values and lengths agreed with
the appropriate one-component controller. The original archive calls this
prototype Orrery. The released policy omits Turnstile.
[Switchback](../switchback/README.md) separately tests a learned way to
choose its timing.

Each row below uses its own panel. All gains are against the frozen
Sextant GRU on the same starts. The score averages rival classes equally
and counts a draw as half a point. Raw win/loss/draw totals need not
reproduce the class average if some classes have more rivals.

| Policy and comparison | Starts | W / L / D | Score | GRU | Gain in points, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Leeward alone](../leeward/pilot.json), 12 Rocketeer and Hybrid rivals | 768 | 1,419 / 111 / 6 | 92.58% | 81.54% | +11.04 [9.38, 12.70] |
| [Narrow](regression.json), 48 classes on the original layouts | 2,304 | 4,040 / 388 / 180 | 89.63% | 88.32% | +1.30 [1.15, 1.45] |
| [Filtered](transfer.json), 18 rivals on fresh layouts | 720 | 1,169 / 199 / 72 | 86.29% | 71.99% | +14.30 [13.15, 15.47] |
| [Orrery](stress.json), 20 changed rivals, six further conditions | 720 | 1,369 / 59 / 12 | 95.49% | 87.50% | +7.99 [6.81, 9.17] |
| [Orrery](alternate.json), 48 classes with alternate pilots | 2,304 | 4,324 / 179 / 105 | 94.98% | 93.96% | +1.02 [0.87, 1.17] |

Narrow adds Bramble and the first check. It went 35–35–26 against
Equinox in the mirror. The original GRU went 9–87–0. These starts were
already used to identify the failure. Filtered adds the offset. On six
Spread Shot rivals with new starts it scored 62.81% against 23.13% for
the GRU. Including Equinox as the control for the full 18-rival panel,
Filtered gained 8.48 points [7.30, 9.65].

Orrery adds Leeward to Filtered. The 20-opponent comparison covers
four new variants each of Hybrid, Rocketeer, Mega Trapper, Tri-Trapper
and Sprayer. Of 1,440 paired games, Orrery turned 124 losses into wins
and five draws into wins. It also turned ten wins and three draws into losses.
The other 1,298 results were unchanged. Trials stop at 1,500 ticks.
These variants share code with earlier opponents. The targeted panels
cannot tell us the overall score against the full roster.

The alternate panel uses fixed opening policies for 47 classes and
Sextant GRU as the Spread Shot opponent. This is an easier field than
the trained Wild roster. Orrery scored 92.71% in this particular mirror.
It accounted for 41 of the 50 losses converted into wins. Performance
fell by a single win each against Rocketeer and Hybrid.

Intervals use 4,000 bootstrap draws within each rival and condition,
keeping seats together for each layout. They cover variation over starts
for these opponents and do not adjust for exploring many subsets.
The experiments are offline. Human and public-game results remain unknown.
The sealed evaluation remains unused.

## Larger checks

The [new 48-class test](field.json) uses 43 evolved Wild controllers,
four fixed openings and Equinox in the Spread Shot mirror. All three
players saw the same 3,072 starts in both seats. Together they played
18,432 games. Orrery scored **90.09%** (5,420–494–230), ahead of
Sextant GRU at 88.07% by 2.02 points [1.77, 2.26] and Equinox at
86.96% by 3.13 points [2.73, 3.52]. Of the prior GRU's losses,
124 became wins and 21 became draws. Eleven wins became losses.
Against Equinox directly in this panel, Orrery tied at 54–54–20.
The earlier GRU went 7–121–0. Delivery with bursts of dropped frames
accounted for 186 of Orrery's 494 losses.

A [further 20 variants](changed.json) of the same five target classes
played eight conditions. Orrery scored 94.38% (2,411–139–10) against
88.32% for the GRU, gaining 6.05 points [5.10, 7.01]. This test used
1,280 new starts, three players and both seats for 7,680 games.

In the [second simulator](away.json), the same 18 opponents and 720
layouts were used with each of two camera settings, 5,760 games in all.
Orrery scored 89.10% against 79.06% for the GRU with the native camera
and 88.99% against 78.96% with the settled camera. The difference in
each case was 10.03 points [8.96, 11.11]. The Spread Shot mirror
accounted for 56.04 points of gain within its class and Rocketeer
for 4.17. The other four classes had zero net change. Most of this
gain therefore comes from fixing a specific mistake. The two camera
results share the same layouts.

The [eight-opponent mirror study](mirror.json) covers 5,376 games.
Orrery scored 63.09% with 1,003 wins, 534 losses and 255 draws. The GRU
scored 16.13%. The paired improvement was 46.96 percentage points
[45.15, 48.69]. Orrery and Equinox produced identical terminal records
on every start. This is a recovery of the older policy's mirror play.

## Inference time

On [9,348 common frames](cost.json) from 48 Equinox streams, median
CPU time per frame over nine rounds was 50.12 µs for Equinox, 59.41 µs
for Sextant GRU and 61.59 µs for Orrery. Orrery took 35.13 µs of wall
time at the median and 216.50 µs at the 95th percentile. This excludes
construction and simulation. Timing differences depend on machine load.

## Reproduction

Run from the project directory after the [standard setup](../../README.md#setup).
The unit tests reconstruct archived outcomes, hashes, seated schedules,
recognition counts and dashboard data. The component pages cover training.

```sh
export S4_MAX_WORKERS=2
node --test --test-concurrency=1 test/orrery.test.js test/leeward.test.js test/switchback.test.js
npm run duel -- 1571400000 Rocketeer standard 0 60 Orrery
node season7/orrery/recipe.js run
node season7/orrery/report.js ablation
node season7/orrery/observe.js
node season7/orrery/observe.js fresh
node season7/orrery/repair.js regression run
node season7/orrery/repair.js transfer run
node season7/orrery/repair.js stress run
node season7/orrery/cost.js
node season7/orrery/repair.js alternate run
node season7/orrery/repair.js field run
node season7/orrery/repair.js changed run
node season7/orrery/repair.js mirror run
node season7/orrery/away.js run
node season7/orrery/evidence.js
```

The two observation commands save the initial and fresh checks under
`runs/s7/orrery-observe.json` and `runs/s7/orrery-offset.json`.
The public dashboard uses their verified copies in this folder.
The four larger primary recipes are `field`, `alternate`, `changed` and
`mirror`. Each works with the same `repair.js NAME run` command.
The separate local command `node season7/orrery/away.js run` requires the
sibling simulator. Its two camera settings share starts. Each recipe
has fixed inputs and can be run without a cloud account.
