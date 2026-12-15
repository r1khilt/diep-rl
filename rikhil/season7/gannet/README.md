# Gannet · combining the learned pilots

Every arm keeps Rapid 5's build. Pair combines [Arc's Rocketeer response](../spindle/rock/README.md) with the full-rate [Gyre](../gyre/README.md) specialist. Gannet adds the conservative forest from [Luff](../luff/README.md). Neural adds the raw neural model trained on Luff's 93,588 simulated games. Its late movement decision comes from visible camera history. A detector watches from the beginning of each duel and permanently suppresses this correction after recognizing a Spread Shot fan. Free tests the forest without that protection.

## Results

The [initial primary trial](http://127.0.0.1:8765/studies.html?study=gannetfirst) used twelve altered rivals in four settings, 192 games per policy. Rapid 5 scored 85.42%, Pair 86.46%, Gannet 85.16% and Neural 86.98%. Neural's gain over Rapid 5 was +1.56 percentage points with an interval of [−1.04, 4.17]. A [separate mirror check](http://127.0.0.1:8765/studies.html?study=gannetpeer) gave every arm six wins, six losses and 60 draws. Pair and Gannet matched in all terminal values.

In the second simulator, an [initial check](http://127.0.0.1:8765/studies.html?study=gannetflightnative) against 14 rivals gave Neural 83.93% against Rapid 5's 82.14%. The [larger study](http://127.0.0.1:8765/studies.html?study=gannetsiblingnative) used two fresh variants of each of twelve classes plus School and Haven 2. Every actor played both seats on 24 layouts per opponent. Screens in this simulator deliver a camera frame every two ticks. Gyre's full-rate response does not activate here.

| Player | Native wins / losses / draws | By opponent | By class | Change from Rapid 5 by class in points with 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Rapid 5 | 1,090 / 143 / 15 | 87.94% | 85.45% | Reference |
| Pair | 1,103 / 131 / 14 | 88.94% | 86.38% | +0.93 [0.45, 1.45] |
| Gannet | 1,109 / 125 / 14 | 89.42% | 86.83% | +1.38 [0.71, 2.08] |
| Neural | 1,123 / 112 / 13 | 90.50% | 87.83% | +2.38 [1.41, 3.39] |

The dashboard weights all opponents equally. Class weighting instead gives each of 14 tank classes equal mass, so School and Haven 2 each get twice the weight of a variant. Neural gained **1.45 points by class [0.67, 2.27] over Pair**. That comparison isolates Luff, as both arms have the same Arc and Gyre. The main and settled cameras reuse the same layouts. They are separate diagnostics. Bootstrap intervals resample layouts within each opponent with both seats together.

## Runtime

[Timing](cost.json) replays 8,012 camera frames from 25 Rapid 5 streams, with a warm-up and seven passes in rotating order. Median CPU time per delivered frame was 127 µs for Rapid 5, 130 for Pair, 135 for Gannet and 134 for Neural. The same test measured 117 µs for Dual 5 and 124 µs for Vortex, which adds the two-tick Gyre response to Neural. Timing depends on the host, frame mix and concurrent work. These measurements cover inference only.

## Reproduction

Run the following from `rikhil/` in a clean results directory. The second simulator requires the sibling checkout under `danny/sim/`. Each run checks that the starting positions agree before comparing the outcomes.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/gannet/recipe.js run first peer
node season7/gannet/recipe.js report first peer
node season7/gannet/away.js run flight Rapid5 Pair Gannet Neural Wait Haven2
node season7/gannet/away.js run sibling Rapid5 Pair Gannet Neural
node season7/gannet/away.js report sibling Rapid5 Pair Gannet Neural
node season7/gannet/away.js report sibling Pair Neural
node season7/gannet/away.js run scout Rapid5 Dual5
node season7/gannet/cost.js
node --test --test-concurrency=1 test/gannet.test.js test/dual.test.js
```
