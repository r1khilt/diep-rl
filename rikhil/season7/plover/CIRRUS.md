# Cirrus

Select **Cirrus** in the [local arena](http://127.0.0.1:8090/) after starting `npm run arena` from `rikhil/`. You play Penta Shot and Cirrus plays Spread Shot. The bot sees every second camera frame, and its commands take an extra tick to arrive. Your client stays at the usual rate. The server now loads each room’s policy and initializes its simulation when the first player connects. Haven 2 remains the default.

The combined controller uses the [published Vortex weights](../../models/vortex.json). [Early](../tern/README.md#three-short-delays) lets an aim correction run alongside late movement when the estimated offset is at least three. [Halo](README.md) allows an existing tracking model to activate on a regular two-tick camera. Both rules depend on visible events. No class, condition, simulator identity or network settings reach the controller. For an existing Vortex deployment the change is one wrapper.

```js
import {cirrus} from './season7/plover/playable.js'
const act = createAgent(cirrus(vortexWeights), side)
const command = act(deliveredFrame)
```

## Paired development screen

The [comparison](http://127.0.0.1:8765/studies.html?study=cirrusjoin) covers two variations each of Hunter, Predator, Twin, Triplet, Machine Gun and Penta Shot. Each pilot played three starts in both seats against each opponent and setting, 576 games per pilot. Both seats received the same timing profile. A draw at the 1,500-tick limit earns half credit. The paired 95% intervals use 4,000 resamples of starts within opponent and setting. Three layouts per cell makes this a small development screen, particularly for individual settings.

| Policy | Wins / losses / draws | Score | Gain over Vortex in points [95% interval] |
| --- | ---: | ---: | ---: |
| Vortex | 240 / 333 / 3 | 41.93% | Reference |
| Halo | 258 / 315 / 3 | 45.05% | +3.13 [1.74, 4.51] |
| Early | 369 / 202 / 5 | 64.50% | +22.57 [20.31, 24.74] |
| Cirrus | 387 / 184 / 5 | 67.62% | +25.69 [23.00, 28.30] |
| Narrow | 380 / 191 / 5 | 66.41% | +24.48 [22.14, 26.82] |

Narrow replaces Halo with the third-size rule from Plover. Cirrus gained 3.13 points [1.74, 4.51] over Early. It changed 159 Vortex losses to wins and one to a draw, but also changed eleven Vortex wins to losses and one to a draw. At one tick of extra input delay the score rose from 35.42% to 87.50%. At nine ticks it rose from 2.78% to just 40.28%. These selected timing conditions explain the large difference. The result says little about an ordinary full-rate match.

On [4,631 common frames](cost.json) per pass, Vortex took a median 79.6 µs of CPU time per delivered frame and Cirrus took 86.8 µs. Cirrus’s 95th percentile wall time was 196.7 µs. The replay used 24 Vortex streams from four delivery settings, one warmup and seven measured passes in rotating order. This measures controller time on one host under load, excluding simulation.

## Reproduce

The CLI plays the published Predator opponent on one of Halo’s fixed starts. Both players receive every other frame and no extra delay. Cirrus wins in 8.72 seconds and Vortex loses in 7.84. The third command inspects the full comparison. Use the last two commands from a clean results directory to replay the games and benchmark the pilots.

```sh
npm run duel -- 1789060036 Predator half 1 60 Cirrus
npm run duel -- 1789060036 Predator half 1 60 Vortex
node season7/plover/combined.js report join
S4_MAX_WORKERS=1 node season7/plover/combined.js run join
node season7/plover/combined.js cost
```

## Second simulator

The [native camera](http://127.0.0.1:8765/studies.html?study=plovercoursenative) trial used 48 variants of 16 classes, School and Haven 2. Each pilot played 14 layouts per rival in both seats. The [settled camera](http://127.0.0.1:8765/studies.html?study=plovercoursesettled) replays the same starts, so the results share evidence. The archives include all 11,200 games.

| Camera | Vortex | Halo | Cirrus | Narrow |
| --- | ---: | ---: | ---: | ---: |
| Native | 93.14% | 93.64% | 93.64% | 93.86% |
| Settled | 93.32% | 93.82% | 93.82% | 94.04% |

Cirrus and Halo produced identical outcomes and durations across these two protocols. The gain against Vortex on each camera was 0.50 percentage points [−0.21, +1.29]. Narrow gained 0.71 points [+0.21, +1.29] on each. The difference between Narrow and Cirrus amounts to only three wins per protocol. This test offers no evidence that Early contributes anything on the second simulator's native feed.

```sh
node season7/plover/wide.js report course Vortex Halo Cirrus Narrow
S4_WORKERS=1 S4_MAX_WORKERS=1 node season7/plover/wide.js run course Vortex Halo Cirrus Narrow
```
