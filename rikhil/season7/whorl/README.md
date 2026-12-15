# Whorl · Triplet movement experiment

**Keep Rapid 5.** Whorl won one extra game in the main comparison. The feedback mechanism tied a simple timed reversal on fresh starts. This study covers 2,952 simulated duels and 1,478,079 ticks excluding timing and tests.

Whorl uses [Rudder's detector](../rudder/index.js) and [Sextile's tracker](../sextile/observe.js). It projects each tracked inbound radius-14 shot onto the line through our center perpendicular to the opponent bearing. Weighting by squared time to crossing favors newly released shots. Once the stream has trailed the current orbit, a smoothed lead of over 60 pixels in the direction of travel can reverse it. A wall or a 100-tick timeout also reverses direction. The minimum commitment is 20 ticks. Rapid 5 runs on every new frame and retains firing and aim.

Eight candidates played 80 games each against the same first-wave Triplet starts, with Rapid 5 as a ninth arm. The best score was 91.875% against 90.625%. Poor results in burst led to a guard permitting only a maximum observed camera gap of two or three ticks. Three candidates and the baseline then played 80 fresh games each. The best scored 86.25% against 85.625%. Consistent two-tick delivery regressed in this second screen, so the frozen version also requires at least one single-tick interval. These selections used development results only.

| Fresh comparison | Games per arm | Rapid 5 | Whorl | Change in points, 95% interval |
|---|---:|---:|---:|---:|
| First-wave Triplet, 14 modes | 336 | 91.67% | 91.96% | +0.30 [−0.89, +1.49] |
| Five new mutations, four modes | 240 | 86.88% | 89.17% | +2.29 [−0.63, +5.21] |
| Three stock openings, four modes | 120 | 89.58% | 89.17% | −0.42 [−4.17, +3.33] |
| First-wave, short and uneven only | 120 | 82.50% | 85.83% | +3.33 [−4.17, +10.83] |

The four modes were short, uneven, loss and jitter. In the last comparison, disabling shot feedback scored 85.83% too. Enabling feedback improved three outcomes and worsened three, with a difference interval of [−4.17, +4.17] points. Wins by tick 350 fell from 24 for Rapid 5 to 14 for Whorl. In the main comparison, the guard left sampled and burst untouched, where Rapid 5 won just 19/24 and 16/24 games. Ten other classes in short and uneven delivery saw zero movement changes across 80 controls.

Games ended at elimination or 1,500 ticks. Draws earn half credit. Intervals resample starts 4,000 times within each opponent and mode, keeping both seats together. They describe the chosen panels. See [the report](report.json) for per-mode breakdowns and [timing](cost.json) for seven rounds replaying 9,131 delivered Rapid 5 frames. Median CPU time was 61.10 µs/frame for Rapid 5 and 61.71 for Whorl.

Run `sh season7/whorl/recipe.sh` from rikhil/ to regenerate the local selection, records, timing and tests. The script overwrites the experiment outputs. Seeds are confined to 2078000000–2078999999 for study schedules, mutations and bootstrap sampling.
