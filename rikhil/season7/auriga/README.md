# Auriga

Auriga keeps Vortex's Spread Shot build. It connects Halo tracking, the Early movement controller, Monsoon's release correction, Swash's recurrent mirror selector, Echo against Gunner Trappers and the Spindrift response to slow mirrors. Every component sees the same delivered camera. [Simple](playable.js) keeps linear prediction and the existing mirror choice. [Lumen](../lumen/README.md) builds on Auriga for a wider set of opponents.

## Development screens

Each row shows score including half a point for draws. A matched start runs from both seats for every policy. The panels target specific weaknesses and have different opponents.

| Panel | Games per arm | Vortex | Simple | Auriga |
|---|---:|---:|---:|---:|
| Seven opponents on four feeds | 112 | 62.95% | 69.64% | 69.20% |
| Three modified Gunner Trappers | 96 | 89.58% | 96.88% | 95.31% |
| Eight slow mirrors on irregular feeds | 144 | 33.33% | — | 46.88% |

The defensive response reduced losses from 71 to 39 on the slow mirrors. Wins rose from 23 to 30 and draws rose from 50 to 75. Dodge, which isolates this response over Adjust, had the same outcomes and durations as Auriga on this panel. Slow mirrors remain a weakness.

## Second simulator

The [evolving roster](http://127.0.0.1:8765/studies.html?study=aurigarivalsnative) used 48 opponents and eight starts per opponent from both seats. Haven 2 had the highest score on both feeds. Strand lost fewer games and had many more draws. Relative to Vortex, Auriga gained 0.65 points [0.00, 1.30] in both views, which share the same layouts. Verify with `node season7/auriga/away.js report rivals Vortex Auriga Simple Strand Haven2 Halo`.

| Camera | Haven 2 | Auriga | Vortex | Strand | Simple | Halo |
|---|---:|---:|---:|---:|---:|---:|
| Native | 91.99% | 91.41% | 90.76% | 90.69% | 90.76% | 90.76% |
| Settled | 91.67% | 90.56% | 89.91% | 89.65% | 89.91% | 89.91% |

The [sibling simulator](away.js) used eight new starts for each of 48 fixed opponents and both seats. Each camera has 768 games per policy. The two views reuse starts and are correlated. On the native feed Auriga won 725, lost 42 and drew once. The gain against Vortex was 0.91 percentage points with a paired 95% interval of [0.13, 1.69] conditional on this roster. Simple won one more game.

| Player | Native | Settled |
|---|---:|---:|
| Vortex | 93.55% | 92.71% |
| Halo | 94.34% | 93.49% |
| Simple | 94.60% | 93.75% |
| Auriga | 94.47% | 93.62% |
| Strand | 94.47% | 94.86% |
| Haven 2 | 92.84% | 92.45% |

The [timing sample](cost.json) used 6,686 delivered frames. Median CPU time per frame across seven passes was 80.2 microseconds for Vortex, 92.0 for Simple and 104.9 for Auriga on this machine. The CPU comparison excludes initial model loading.

## Larger checks

The [Gunner Trapper study](http://127.0.0.1:8765/studies.html?study=aurigagunner) uses 12 additional pilot variants on 19 settings at 12 layouts each in both seats. Vortex scored 58.73%, Simple 81.28% and Auriga 84.21% over 5,472 games each. Vision and Forecast had the same score as Auriga. All of these pilots keep the speed-five build.

On the [48 training lines](http://127.0.0.1:8765/studies.html?study=aurigaleague) with 14 settings, Auriga scored 88.59%, Vortex 88.48% and the speed-two Strand 89.24%. Each played 5,376 games. The specialist improvement against Gunner Trappers did not produce an equally large change across this roster.

## Reproduction

From the project subdirectory, these commands validate records and measure local inference. The second simulator needs the setup described in [the sibling guide](../plover/CIRRUS.md#second-simulator) to play new games.

```sh
node season7/auriga/recipe.js report Vortex start target counter gunner league
node season7/auriga/away.js report field Vortex Auriga Simple Strand Haven2 Halo
node season7/auriga/recipe.js cost
```

For new runs in a clean workspace, use `S4_MAX_WORKERS=1 node season7/auriga/recipe.js run start target counter` and `S4_MAX_WORKERS=1 node season7/auriga/away.js run field Vortex Auriga Simple Strand Haven2 Halo`. The recipe also supports `show` to list all scheduled sizes and configuration hashes.
