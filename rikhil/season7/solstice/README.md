# Solstice and Facets

[Solstice](../../models/solstice.json) adds the [Glint](../glint/README.md)
long-range forecast to [Polar](../polar/README.md). It takes the aim
correction whenever the camera tracker has enough evidence.
[Facets](../../models/facets.json) waits for another visual cue before
taking the correction. Both retain the same movement controller and legal
level-45 Spread Shot build, 0/2/3/7/7/7/7/0 in game order. Neither sees the
opponent class, simulator state, seed or network settings.

Play in the [local arena](http://127.0.0.1:8090/) or run from `rikhil/`.

```sh
npm run duel -- 1340600000 Ranger standard 0 60 Solstice
npm run duel -- 632000000 Helm standard 0 60 Facets
```

## Primary simulator

The [43-class comparison](../../dashboard/series7.html#classes) used one
evolved opponent per class, with both seats on 4,928 independent layouts.
The three main bots played 9,856 games each. The fourth player, Center,
used a simpler motion forecast on the first 14 classes only. That added
6,144 games for a total of **35,712**. Each game lasted at most 1,500
ticks. All results are from offline development.

| Player | Wins | Losses | Draws | Class-weighted score | Gain over Polar in points, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Solstice | 8,143 | 1,329 | 384 | 85.71% | +7.66 [7.34, 8.01] |
| Facets | 7,729 | 1,761 | 366 | 82.14% | +4.09 [3.90, 4.30] |
| Polar | 6,864 | 2,627 | 365 | 78.05% | Reference |

We gave each class equal weight and each draw half credit. The [recipe](recipe.js)
uses 32, 24 or 8 starts within each opponent and condition. Raw totals therefore
weight the larger groups more. The paired 95% intervals resample whole starts
4,000 times within each fixed opponent and condition. They measure variation
over starting layouts for these specific opponents. The [historical league](../clash/README.md)
gave all three bots identical outcomes against its 20 rivals. Its schedule is
a separate development benchmark.

## Is learned aim necessary?

On the 14-class control subset Center scored 85.63% and Solstice scored 83.54%.
The simpler forecast gained 2.09 points [1.57, 2.61]. We renamed Center to
Daybreak for a [follow-up](transfer.json) on 15 modified opponents.
At each of 1,920 new starts both bots played both seats. Daybreak went
3,319–99–422 and Solstice went 3,376–144–320. Daybreak had fewer losses
and more draws. Its score of 91.93% against Solstice's 92.08% gave a
difference of −0.16 points [−0.79, +0.49]. The original edge did not hold.
On [600 more starts in the second simulator](replica.json), Daybreak
scored 96.04% and Solstice 94.96%, a difference of +1.08 points
[−0.04, +2.25]. Both camera settings gave the same aggregate result.
These 4,800 games leave the overall choice unresolved.

## Separate simulator and runtime

Each [camera comparison](paired.json) has its own start sample. Native and
settled cameras replay the same initial positions and must be analyzed
separately. Every gain below is for the native camera.

| Pair | Independent starts | Games including both camera settings | Paired gain in points |
| --- | ---: | ---: | ---: |
| Polar over Aurora | 384 | 3,072 | +7.86 [6.28, 9.46] |
| Solstice over Polar | 288 | 2,304 | +7.99 [4.95, 10.94] |
| Facets over Polar | 480 | 3,840 | +10.94 [8.96, 12.81] |

The two gains over Polar do not establish which variant is better. Use the
primary comparison or schedule a direct paired study to answer that question.

Each bot replayed the same 5,282 camera frames in six timed passes after
warm-up. [Upper median CPU times](cost.json) in microseconds per delivered
frame were 71.6 for Polar, 81.7 for Solstice and 81.0 for Facets. These
exclude construction, simulation and network latency. Runtime depends on
hardware and load.

## Reproduction

Run from `rikhil/` with the [project dependencies](../../README.md#setup).
The [Glint instructions](../glint/README.md) reproduce the original training
and the separately scaled fit. The deployed policies here use the original
weights. The test below reconstructs the published numbers directly from the
[primary packets](primary.json), camera packets and component archives.

```sh
S4_MAX_WORKERS=2 node --test --test-concurrency=1 test/solstice.test.js test/clash.test.js
export S4_MAX_WORKERS=2
node season7/solstice/recipe.js
for i in 0 1 2
do
  node season7/polar/bench.js solstice-test-$i runs/s7/solstice-test-$i-in.json
done
node season7/solstice/transfer.js run
node season7/solstice/cost.js
```

The following steps collect the component controls and regenerate both
dashboard tables. The secondary runs require the sibling simulator.
Use a fresh checkout for new results to preserve original archives.

```sh
node season7/polar/recipe.js
for i in 0 1 2 3
do
  node season7/polar/bench.js polar-wave-$i runs/s7/polar-wave-$i-in.json
done
node season7/lens/compare.js
node season7/polar/bench.js polar-lens runs/s7/polar-lens-in.json
node season7/solstice/primary.js
node season7/polar/away.js
node season7/solstice/away.js
node season7/solstice/selection.js
node season7/solstice/archive.js
node season7/solstice/replica.js run
```
