# Strand and Halo on the same 48 classes

## Altered opponents

[A wider panel](http://127.0.0.1:8765/studies.html?study=strandgeneral) tested four variants of each of twelve classes across fourteen settings with six starts per cell and both seats. Across 8,064 games per policy Vortex scored 94.64%, Two 96.09%, Lagoon 96.51% and Strand 96.69%. Strand won 7,746 games, lost 216 and drew 102. The gain over Vortex was 2.05 points [1.59, 2.51]. Adding Halo tracking to Lagoon gave 0.18 points [0.09, 0.27]. These intervals resample starts within each fixed opponent and setting. Run `node season7/strand/study.js report general`.

## Fixed classes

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

Run from `rikhil/`. Use `report` to reconstruct from the published measurements. In a separate clean checkout replace `report` with `run` to simulate again. The second simulator needs the sibling `danny/booster/sim/` checkout. Matching public starting coordinates are checked separately for every arm.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/strand/study.js report first
node season7/strand/away.js report roster Vortex Haven2 One Two Lagoon Strand Halo Plover
node season7/strand/away.js report roster Halo Strand
node season7/strand/away.js report roster Lagoon Strand
node --test --test-concurrency=1 test/strand.test.js
```

## Evolving opponents on the second simulator

The separate [48-pilot comparison](http://127.0.0.1:8765/studies.html?study=strandchallengenative) uses nine classes from the development league. There are eight layouts per opponent with both seats, giving 768 games per view for each policy. Native and settled replay the same layouts. Spread Shot receives more weight in this panel than in the 48-class test.

| Pilot | Native W/L/D | Native score | Settled W/L/D | Settled score |
| --- | ---: | ---: | ---: | ---: |
| Haven 2 | 695/54/19 | 91.73% | 693/56/19 | 91.47% |
| Vortex | 681/48/39 | 91.21% | 673/51/44 | 90.49% |
| Halo | 680/49/39 | 91.08% | 672/52/44 | 90.36% |
| Strand | 620/39/109 | 87.83% | 626/37/105 | 88.35% |
| Lagoon | 620/39/109 | 87.83% | 628/35/105 | 88.61% |

Strand lost nine fewer native games than Vortex but also won 61 fewer. Its paired change was −3.39 percentage points [−5.34, −1.43] on native and −2.15 [−4.04, −0.20] on settled. Haven 2's native lead over Vortex was only +0.52 [−1.56, 2.54]. Run `node season7/strand/away.js report challenge Vortex Strand Lagoon Halo Haven2` to check the public starts and reconstruct the results.

## Full 48-class comparison on the training simulator

The three additional panels contain 64,512 games across six policies. Each uses eight layouts per opponent and setting with both seats. Opponents are fixed, including School and Haven 2.

| Feed | Games per arm | Haven 2 | Vortex | Two | One | Lagoon | Strand |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Full rate](http://127.0.0.1:8765/studies.html?study=strandstandard) | 3,840 | 93.87% | 94.40% | 94.10% | 92.97% | 94.57% | 94.57% |
| [Irregular](http://127.0.0.1:8765/studies.html?study=strandvaried) | 3,840 | 92.99% | 94.21% | 95.96% | 96.03% | 95.81% | 95.81% |
| [Two-tick](http://127.0.0.1:8765/studies.html?study=strandhalf) | 3,072 | 95.00% | 96.70% | 96.63% | 96.44% | 96.86% | 97.12% |

On irregular feeds, One lost 107 games versus 210 for Vortex. Its advantage of 1.82 percentage points [1.11, 2.53] reversed on the full-rate panel, where it scored 1.43 points lower [−2.11, −0.77]. The tank build stays fixed for the whole match. One cannot switch builds after observing the camera. At half rate, tracking helped Strand gain 0.26 points over Lagoon [0.03, 0.49]. The 0.42-point gain over Vortex remains uncertain [−0.24, 1.07]. Recheck with `node season7/strand/study.js report standard varied half`.

## Evolving roster and direct mirrors

The [five-rival comparison](http://127.0.0.1:8765/studies.html?study=strandmirrors) includes Vortex, Two, One, Haven 2 and Lagoon. Across fourteen settings with twelve paired layouts each, Strand went 345 wins, 191 losses and 1,144 draws. Vortex went 344, 369 and 967. With draws worth half the gain was 5.33 percentage points [3.81, 6.88]. Simply switching to Two yielded 5.18 points [3.63, 6.73]. The gain came mostly from preventing losses. Two and Lagoon both appear on the opposing side.

On the [48 evolving pilots](http://127.0.0.1:8765/studies.html?study=strandother) with 6,720 games each, Vortex won 5,722 and lost 425. Strand won 5,570 and lost 255. The score difference narrowed to 0.13 points [−0.50, 0.77]. Lagoon beat Two by 2.11 points [1.64, 2.57] on this broader panel. These intervals pair the two seats and condition on this roster. Use `node season7/strand/study.js report mirrors other` to reproduce the comparison.
