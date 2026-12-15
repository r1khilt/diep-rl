# Capstan

This ablation measures how much of the gain over [Orrery](../orrery/README.md)
comes from two visual responses and how much comes from changing model
size. Timing adds Switchback against Twin and Triplet. Pursuit adds
Updraft against Tri-Angle and Booster. Capstan combines them. Fresh swaps
Orrery's tactical selector for the [scaled GRU](../sextant/README.md).
Scaled makes the same replacement in Capstan. The offset guard stays fixed.

The six studies used **92,928 offline games and 36,605,216 ticks**.
Each score gives a draw half a point. The paired intervals resample starts
within opponent and condition, keeping opposing seats together. Each row
uses the control on its own starts. Some panels compare more than two models.

| Study | Comparison | Games per model | Score | Control | Gain in pp [95%] |
| --- | --- | ---: | ---: | ---: | ---: |
| [Components](isolate.json) | Timing vs Orrery | 1,152 | 83.55% | 80.34% | +3.21 [2.47, 3.95] |
| Same | Pursuit vs Orrery | 1,152 | 88.45% | 80.34% | +8.12 [7.25, 9.03] |
| Same | Capstan vs Orrery | 1,152 | 91.67% | 80.34% | +11.33 [10.20, 12.46] |
| [Changed rivals](timing.json) | Capstan vs Orrery | 5,376 | 93.55% | 84.51% | +9.03 [8.49, 9.56] |
| [Selector](scale.json) | Fresh vs Orrery | 4,032 | 94.49% | 93.71% | +0.78 [0.22, 1.35] |
| Same | Fresh vs table | 4,032 | 94.49% | 93.51% | +0.98 [0.45, 1.53] |
| Same | Fresh vs mean pooling and GRU | 4,032 | 94.49% | 94.48% | +0.01 [−0.22, 0.24] |
| [New conditions](stress.json) | Fresh vs Orrery | 5,376 | 95.92% | 95.48% | +0.44 [−0.02, 0.88] |
| [48 classes](cross.json) | Capstan vs Orrery | 4,608 | 91.88% | 90.96% | +0.92 [0.72, 1.12] |
| Same | Scaled vs Capstan | 4,608 | 92.06% | 91.88% | +0.17 [−0.01, 0.37] |
| [48 classes, 14 conditions](field.json) | Scaled vs Orrery | 16,128 | 92.09% | 90.79% | +1.30 [1.13, 1.47] |

The two responses were complementary. The scaled GRU improved on the
table but its advantage over a GRU that averaged the objects remained
uncertain. In the 48-class study the two visual responses accounted for
most of the total gain. The larger GRU also had a small inconclusive
advantage inside [Windrose](../windrose/README.md).

## Reproduction

From `rikhil/`, rebuild the comparisons and inspect the schedules with

```sh
node season7/capstan/recipe.js
node season7/capstan/report.js
node --test --test-concurrency=1 test/capstan.test.js
```

To rerun the games from a clean checkout, use the frozen [recipe](recipe.js).
The second command rebuilds the summary under the ignored runs directory.

```sh
S4_MAX_WORKERS=1 node season7/capstan/run.js run isolate timing scale stress cross field
node season7/capstan/report.js
```
