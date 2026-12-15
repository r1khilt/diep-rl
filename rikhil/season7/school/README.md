# School

School is a Factory controller for offline duels against Spread Shot. **It raised the score against four familiar rivals from 27.90% to 36.95% on fresh starts.** It came close to even against Windrose. The heavily armored Plain0 remained a difficult matchup.

Use [local.json](local.json) with `createSchool(weights, side)` from [index.js](index.js). The weights include the frozen Kitehawk pilot and the fitted aiming parameters. [pursuit.json](pursuit.json) preserves the first successful hand-selected variant for separate experiments.

## Confirmation

Each point is one win or two draws. The twelve settings received equal weight. These local runs used both seats of 16 starts per rival and setting on familiar rivals, 10 on altered rivals and seven in the ablation. The difference intervals come from 4,000 paired bootstrap replicates resampling whole two-seat layouts within each rival and setting.

| Comparison | Games per arm | Reference | School | Change in percentage points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Fresh starts vs Kitehawk | 1,536 | 27.90% | 36.95% | +9.05 [6.84, 11.17] |
| Same starts vs Osprey | 1,536 | 21.78% | 36.95% | +15.17 [12.79, 17.61] |
| Six altered rivals vs Kitehawk | 1,440 | 24.69% | 33.58% | +8.89 [6.63, 11.18] |
| Separate starts vs School with pursuit disabled | 672 | 32.22% | 37.95% | +5.73 [2.23, 9.23] |

The reference and School columns compare two Factory players facing the same Spread Shot opponents. On fresh starts School had 566 wins, three draws and 967 losses. Relative to Kitehawk, 247 outcomes improved, 107 worsened and 1,182 stayed unchanged.

| Fresh rival | Kitehawk | School | Change in percentage points, 95% interval |
| --- | ---: | ---: | ---: |
| Windrose | 30.73% | 49.22% | +18.49 [13.28, 23.44] |
| Plain0 | 23.96% | 25.13% | +1.17 [−1.82, 4.30] |
| Plain3 | 22.66% | 31.51% | +8.85 [4.43, 13.02] |
| Plain6 | 34.25% | 41.93% | +7.68 [2.73, 12.50] |

Altered rivals include previously unused speed allocations, extra lead, forward pressure, a mobile build and a turning correction. They share a pilot family. Intervals measure variability across starts with these rivals held fixed. Subgroup intervals have no multiple-comparison correction. Some full-rate settings weakened, including a 7.03-point decline under perturbed physics on familiar rivals. Irregular delivery improved most, but scores remained low in several settings. The simulator results do not establish performance in the live game.

## Independent replication on four familiar rivals

The [larger rematch](http://127.0.0.1:8765/studies.html?study=schoolrematch) kept all three Factory controllers fixed and added 40 layouts in each of 14 settings against each rival. Each controller played both seats of all 2,240 starts. In 13,440 simulations the score advantage over Kitehawk persisted, with a gain against each rival. The smaller difference between the fitted controller and hand-selected pursuit is uncertain.

| Factory controller | Wins | Losses | Draws | Score | Paired gain over Kitehawk in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kitehawk | 1,204 | 3,270 | 6 | 26.94% | Reference |
| Pursuit | 1,560 | 2,914 | 6 | 34.89% | +7.95 [6.60, 9.31] |
| School | 1,606 | 2,869 | 5 | 35.90% | +8.96 [7.59, 10.40] |

School gained 1.02 points over Pursuit [−0.38, +2.38]. Relative to Kitehawk it changed 755 losses to wins and 355 wins to losses. Its strongest score was 46.25% against Windrose and its weakest was 25.80% against Plain0. This is evidence for pursuit on these matchups. Spread Shot still won most of the games.

To inspect the saved data use `node season7/school/rematch.js rematch`. To simulate the new schedules from scratch in a clean results directory, run `S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/school/independent.js run rematch trained`. The rematch starts at seed 1,918,100,000.

## Does the fitted response help against other pilots?

School gained **13.34 percentage points over Kitehawk** and **3.34 over Pursuit** on [14 other Spread Shot pilots](http://127.0.0.1:8765/studies.html?study=schoolplayers). The four training opponents were absent. The three Factory controllers played both seats of 28 new layouts per opponent in each of 14 settings. They shared 5,488 starting layouts, for a total of 32,928 games and 6,661,588 ticks.

| Factory controller | Wins | Losses | Draws | Score | Gain over Kitehawk in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kitehawk | 3,762 | 7,191 | 23 | 34.38% | Reference |
| Pursuit | 4,851 | 6,084 | 41 | 44.38% | +10.00 [9.07, 10.96] |
| School | 5,218 | 5,719 | 39 | 47.72% | +13.34 [12.39, 14.31] |

The paired 95% interval for School versus Pursuit was +2.39 to +4.27 points. Each resample keeps both seats of a layout together within opponent and setting. School improved on Kitehawk against all 14 rivals, with scores ranging from 40.75% against PPOFirst to 52.87% against Intercept. These pilots share parts of their controllers. This result describes the roster as tested and still leaves Factory below 50% overall.

Inspect the records with `node season7/school/rematch.js players`. Regenerate them in a clean results directory with `S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/school/independent.js run players held`.

## Across all 48 classes

School scored **86.96%** on the [48-class roster](http://127.0.0.1:8765/studies.html?study=schoolbreadth). It led Kitehawk on 36 opponents, tied on four and fell behind on eight. Each controller played both seats of 12 fresh layouts for every opponent and setting, for 48,384 games and 13,716,490 ticks in total.

| Factory controller | Wins | Losses | Draws | Score | Gain over Kitehawk in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kitehawk | 13,464 | 2,558 | 106 | 83.81% | Reference |
| Pursuit | 13,852 | 2,141 | 135 | 86.31% | +2.50 [1.99, 3.02] |
| School | 13,957 | 2,035 | 136 | 86.96% | +3.15 [2.63, 3.67] |

The fitted controller gained 0.65 points [0.16, 1.13] over Pursuit. Its weakest matchup was Ranger with 103 of 336 possible points, down from Kitehawk's 133. Against Spread Shot, it gained 39 points, reaching 155.5 of 336. The broader roster includes one pilot per class. It gives Spread Shot one forty-eighth of the weight.

Run `node season7/school/rematch.js breadth` to reconstruct the comparison, or `S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/school/independent.js run breadth wide` for a new simulation in a clean results directory.

## How it works

Kitehawk still moves the Factory and controls the formation between volleys. A separate camera tracker associates visible friendly minions and estimates each release phase from nearby newly observed pellets. Gaps in delivered ticks broaden the timing window. Minions close to firing vote on a common cursor, with more weight on closer and more precisely timed releases.

For each voter, two iterations estimate the time to intercept the opposing body. The first part of the prediction carries the observed velocity forward under drag. The remaining displacement mixes constant velocity with a pursuit hypothesis. The opponent may be accelerating toward a point just ahead of the moving Factory. The selected policy projects that point 1.95 ticks ahead and gives the hypothesis a weight of 0.582. Disabling this term leaves the remaining timing, movement and targeting code unchanged.

The controller sees the rounded camera, its build and the public arena size. Game labels, opponent builds, seed, seat and transport configuration stay in the evaluator. The evaluator reads health for adjudication. Both alive at 1,500 ticks or simultaneous elimination scores a draw.

## Selection and cost

The first screens compared legal stat allocations, stable circular movement, and six aiming variants. The best aiming arm scored 77 points to Kitehawk's 49 over 192 games. None of the alternative builds or circular movement arms beat Kitehawk on their panels.

A cross-entropy search fit ten parameters over ten rounds. Each round ranked ten candidates on 96 common games with a small preference for earlier wins and later losses, then updated the search mean and variance from the top four. A disjoint 672-game-per-arm selection favored the round-five mean with 267 points over the final mean with 253.5, the initial pursuit variant with 227.5 and Kitehawk with 174.5. All confirmation panels used the same frozen round-five mean.

| Local stage | Duels |
| --- | ---: |
| Build, aim and movement screens | 4,416 |
| Cross-entropy fit | 9,600 |
| Selection | 2,688 |
| Fresh starts, three arms | 4,608 |
| Altered rivals, two arms | 2,880 |
| Pursuit ablation, two arms | 1,344 |
| Total | 25,536 |

The ledger counts 6,472,848 simulated ticks. It excludes unit tests, timing streams and independently run comparisons. On 2,388 shared camera frames with nine timed passes, median CPU time per frame was 99.88 µs for School and 82.12 µs for Kitehawk. Wall-clock timing is machine dependent.

## Reproduce

From `rikhil/` with the pinned simulator dependencies built, run `sh season7/school/recipe.sh`. The recipe uses a single simulation loop and writes raw local logs to ignored `runs/s7/school-*` files. Only local seeds 1,911,000,000 through 1,917,999,999 are allocated to this study. Numeric timings vary by machine.

Run `S4_MAX_WORKERS=1 S4_WORKERS=1 node --v8-pool-size=1 --single-threaded-gc --test --test-concurrency=1 test/school.test.js` to reconstruct confirmation tables from [evidence.json](evidence.json), check selection and seed separation, and replay a changed layout in both seats. Each packed integer is `(outcome + 1) * 1501 + elapsedTicks`, in schedule and arm order from [evaluate.js](evaluate.js). [report.json](report.json) includes arm and outcome hashes, per-setting results, search means and all stage totals.
