# Foil · choosing a mirror response from the camera

The question is whether the player should keep the original controller or switch to Gyre. [The earlier paired study](../gyre/README.md) contains the outcomes of both choices on each of 2,400 starts and seats. In 545 cases the result differs. A draw counts half. Foil predicts the gain from switching, using 24 quantities measured before the first differing command.

The collector independently replays both actors until the fan detector triggers. The two prefixes must agree on the decision tick and feature vector. The sensor uses up to 64 delivered frames and the current camera. It estimates projectile speed from short tracks, measures relative movement and counts visible objects. The training target is the difference between the two game scores. No ID, layout seed, seat, true health, future frame or transport label enters the policy. A replay test confirms that each selected branch reproduces both health values, duration and result on changed outcomes from both seats.

| Rule | Leave one rival out, 2,400 games | [Four new pilots](http://127.0.0.1:8765/studies.html?study=foilfirst), 72 games each |
| --- | ---: | ---: |
| Base5 | 49.50% | 50.00% |
| Gyre5 | 50.77% | 53.47% |
| Measured speed threshold | 51.06% | — |
| Ridge regression | 51.25% | 52.78% |
| Ridge without the four speed sensors | 50.77% | — |
| Forest | 51.17% | 54.17% |

Each [Fold entry](http://127.0.0.1:8765/studies.html?study=gyrepool) uses predictions from models fit to the other eleven rivals. The forest has 80 shallow trees. Disjoint sets of layouts determine each tree's partitions and estimate the leaf values. The dashboard intervals condition on fitted choices. The 2,400 selected continuations reuse existing games. Only the separate 288-game trial adds to the simulation count.

The fitted linear and forest policies each differed from Gyre5 by half a point of total game credit on new starts, in opposite directions. Both intervals include zero. Neither replaces Gyre5.

Rebuild from the committed Gyre outcomes, then run the new trials in a clean results directory.

```sh
node season7/foil/collect.js run
node season7/foil/fit.js fit
node season7/foil/fit.js verify
S4_MAX_WORKERS=1 node season7/foil/recipe.js run first
node season7/foil/recipe.js report folds first
node --test test/foil.test.js
```

## Larger tests of the learned switch

Against eight [unfamiliar mirror builds](http://127.0.0.1:8765/studies.html?study=foilseparate), Gyre 5 scored 51.33% in 1,280 games. Base 5 scored 48.63%. All four learned switches scored between 50.94% and 51.17%. On [14 evolving mirrors](http://127.0.0.1:8765/studies.html?study=foiladapted), Forest scored 88.99% over 1,680 games versus 88.90% for Gyre 5. The paired interval for the difference spans −0.15 to +0.33 points. These results support retaining Gyre 5. Linear and Base 5 had the same outcomes on 432 off-rate controls. Verify using `node season7/foil/recipe.js report separate adapted unchanged`.

## Larger comparison against familiar rivals

On [22 fresh starts per opponent and setting](http://127.0.0.1:8765/studies.html?study=foilbalance), Forest scored 51.04% and Gyre5 scored 50.40%. The paired gain was 0.64 percentage points [0.21, 1.08]. The speed threshold scored 51.10%. All six policies played 2,640 games each. The opponents were used to fit the decision rule.

A separate [full-rate trial on top of Vortex](http://127.0.0.1:8765/studies.html?study=vortexsteady) gave Forest 48.49% versus 48.70% for Vortex. The difference was −0.21 points [−0.68, 0.26] in 960 games each. Use `node season7/foil/recipe.js report balance` and `node season7/gannet/fullrate.js report steady` for the two comparisons.
