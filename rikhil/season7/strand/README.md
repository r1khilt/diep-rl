# Strand and Halo on the same 48 classes

**Halo won three more games. Strand lost two fewer.** The [native camera test](http://127.0.0.1:8765/studies.html?study=strandrosternative) leaves their ranking uncertain. The clearest result is that enabling the same tracking change helped both Vortex and Lagoon in this simulator.

All eight players faced exactly the same eight layouts per class in both seats. Each played 768 native games on the second simulator. There were 48 opponents, including School and Haven 2, with no additional weight on mirror matches. A draw earns half a win. The 95% intervals resample whole starts separately for each fixed opponent.

| Controller | Native wins / losses / draws | Score | Change from Vortex in points, 95% interval |
| --- | ---: | ---: | ---: |
| Haven 2 | 692 / 75 / 1 | 90.17% | −3.84 [−5.53, −2.15] |
| Vortex | 720 / 44 / 4 | 94.01% | Reference |
| One | 696 / 46 / 26 | 92.32% | −1.69 [−3.32, 0.00] |
| Two | 714 / 44 / 10 | 93.62% | −0.39 [−2.08, +1.30] |
| Lagoon | 716 / 43 / 9 | 93.82% | −0.20 [−1.82, +1.37] |
| Strand | 728 / 31 / 9 | 95.38% | +1.37 [−0.26, +3.06] |
| Halo | 731 / 33 / 4 | 95.44% | +1.43 [+0.91, +1.95] |
| Plover | 727 / 37 / 4 | 94.92% | +0.91 [+0.26, +1.56] |

Strand minus Halo was −0.07 points [−1.63, +1.63]. The [settled camera](http://127.0.0.1:8765/studies.html?study=strandrostersettled) reuses each native start. There Strand scored 95.18% and Halo 94.92%. The matched change was +0.26 points [−1.37, +1.89]. The two cameras provide 12,288 simulated games in all, with 384 unique starting layouts.

## What changes

One and Two change the speed and durability allocation before the game. [Lagoon](../lagoon/README.md) adds online motion estimation to Two. Halo enables an existing tracking correction in Vortex when timing is regular at two ticks. Strand enables that same correction on Lagoon. Plover uses a stricter recognition rule. A policy sees only delivered camera observations and the public map side. The [deployment factory](playable.js) creates each build without loading a benchmark.

On the [first simulator's ten-opponent screen](http://127.0.0.1:8765/studies.html?study=strandfirst) each player played 240 games. Vortex scored 83.75%, One 88.13%, Two 87.50%, and Lagoon and Strand each scored 87.71%. This roster gives one fifth of its weight to Factory and Spread Shot. The 48-class roster gives those two classes one twenty-fourth.

[CPU timing](cost.json) used 6,974 delivered frames from 30 streams in seven passes. Median CPU time per frame was 87.5 µs for Vortex, 91.2 µs for Lagoon and 91.4 µs for Strand. Strand's 95th-percentile wall time was 235 µs. The measurement excludes simulator and construction time.

## Reproduction

Run from `rikhil/`. Use `report` to reconstruct from the published measurements. In a separate clean checkout replace `report` with `run` to simulate again. The second simulator needs the sibling `danny/sim/` checkout. Matching public starting coordinates are checked separately for every arm.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/strand/study.js report first
node season7/strand/away.js report roster Vortex Haven2 One Two Lagoon Strand Halo Plover
node season7/strand/away.js report roster Halo Strand
node season7/strand/away.js report roster Lagoon Strand
node --test --test-concurrency=1 test/strand.test.js
```
