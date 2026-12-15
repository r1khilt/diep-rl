# Spoke

**The late pursuit adjustment helped Variable against the tested Octo Tanks. It tied the playable Rapid 5.** Keep the two pilots separate when interpreting the results. The Auto Gunner variants remain experimental.

The frozen [radial-only.json](radial-only.json) adjusts movement after tick 700 and leaves the original aim intact. It detects three nearly perpendicular pairs of radius-14 circles near a visible round body at three-to-six tick intervals. A smoothed body track predicts motion through short occlusions. A forward drive closes the distance, a lateral term follows the motion of the target, and wall avoidance limits pursuit near the arena boundary. The actor receives only the rounded camera, its side length and the original pilot. No class label, seed, seat or server state reaches it.

Use `createSpoke(params, side, createAgent(pilot, side))` from [index.js](index.js). The reference is Variable from `season7/sirocco/extension.js`. The Rapid 5 experiment loads `models/rapid5.json`.

## Frozen comparisons

The independent radial and Rapid 5 panels each use three fixed Octo openings and four new mutations of the mobile opening. Every rival plays both seats under all 14 settings, with eight starts per setting on Variable and six on Rapid 5. These panels use separate mutations and starts, so they test transfer within each pilot. A score awards half credit for draws. The intervals resample paired two-seat layouts 4,000 times within each setting and rival. Subgroup estimates are descriptive.

| Pilot and field | Games per arm | Original score | With Spoke | Difference in points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Variable, all | 1,568 | 91.61% | 93.65% | +2.04 [1.21, 2.81] |
| Variable, fixed openings | 672 | 86.46% | 85.79% | −0.67 [−2.23, 0.82] |
| Variable, new mutations | 896 | 95.48% | 99.55% | +4.07 [3.24, 4.91] |
| Rapid 5, all | 1,176 | 95.41% | 95.41% | 0.00 [−0.21, 0.17] |
| Rapid 5, fixed openings | 504 | 89.78% | 89.68% | −0.10 [−0.60, 0.20] |
| Rapid 5, new mutations | 672 | 99.63% | 99.70% | +0.07 [0.00, 0.22] |

The gain on Variable came from new mutations. On its fixed quick opening the adjustment lost seven points over 224 games, and on its heavy opening it lost 1.5. Variable recorded more outright losses overall, rising from 79 to 96. This matters if avoiding defeat is more valuable than converting a draw.

On Variable, 93 of 105 original draws became wins, six remained draws and six became losses. Seven losses became wins. Eighteen original wins became losses and one became a draw. On Rapid 5, two draws became wins and one win became a loss. Only 59 of 1,176 Rapid 5 games activated the correction versus 364 of 1,568 Variable games. Before the adjustment, Rapid 5 already had only six draws in its panel. A separate 112-game-per-arm mirror check against Variable and Rapid 5 as rivals gave identical scores with and without the adjustment on each pilot.

## Pre-intervention motion

The [motion replay](motion.json) covers only games that eventually triggered the adjustment. It observes the unchanged pilot during camera ticks 500 through 699. Rows contain the duel index, mean visible speed, path straightness, mean range, visibility fraction and last visible own health fraction. Grid movement is added back before measuring the opponent. Gaps over seven ticks break tracks. Straightness measures displacement divided by distance traveled over continuous segments of at least 24 ticks.

On Variable, speed was more informative than straightness. Below five camera units per tick the intervention lost 5.5 points in 82 games. From five to under seven it gained 19 in 156, and at seven or above it gained 17.5 in 122. Four lacked a measurable track. The changes were similar per game for paths with straightness of at least 0.8 (+19/220) and more curved paths (+10.5/132). With less than half health remaining the change was −6/40, compared with +38/324 otherwise. These are exploratory associations, sensitive to which rivals survived that long. Rapid 5 had only three changed outcomes. No new decision rule was fitted on these replays.

## Why the other branches stayed out

The first screen tried closing, weaving, matching lateral speed and replacing aim. For Auto Gunner the most promising responses alternated a short sideways move while closing. The preliminary detector also activated on fading projectiles from Rocketeer and Skimmer. On 1,288 other-class games the original policy dropped six points. A stricter version vetoed projectile signatures associated with large or satellite shots and required another quarter-turn volley for radial movement.

The strict combined variant scored 21 extra points in 2,352 new games but increased losses by tick 350 from 130 to 153. Forecasting incoming lanes failed to win its selection round. A speed-dependent deferral reduced the early increase to two on another 3,136 games but cost 11.5 points against Auto Gunner. The selected radial branch alone keeps the original pilot for the first 700 ticks. It cannot reduce earlier losses. No late branch was chosen using the results of its subsequent independent panel.

The broader strict policy had zero interventions across 1,288 other-class mutations and 1,344 additional matches enriched for Triple Twin, Gunner, Quad Tank, Auto 5, Auto 3, Skimmer, Rocketeer and Penta Shot. The speed-filtered version had zero interventions on another 1,288 controls. The radial-only branch uses the same strict signature and further restricts activation. Rare false positives remain possible outside these tested panels.

## Reproduction and evidence

From `rikhil/`, run `sh season7/spoke/recipe.sh` with the pinned simulator dependencies built. Run `S4_MAX_WORKERS=1 S4_WORKERS=1 node --v8-pool-size=1 --single-threaded-gc --test --test-concurrency=1 test/spoke.test.js` for schedule, evidence, trigger and deterministic replay checks. The optional probe and diagnosis scripts inspect camera signatures. They are outside the study totals.

Each stage file packs result, duration and active observations into `((outcome+1)*1501+ticks)*1501+active` in schedule order. [run.js](run.js) reconstructs the task and arm metadata. The separate [report](report.json) includes roster hashes, scores, early outcomes, uncertainty and control activation. [cost.json](cost.json) times controllers on identical camera streams. All timing measurements are host dependent.

The study totals 53,536 duels and 18,001,540 ticks. The separate camera diagnostics used 423 additional 700-tick prefixes, for 296,100 replay ticks. Counts exclude test runs, timing and optional probes. On 5,304 shared delivered frames across nine passes, median CPU time was 79.80 µs per frame for Variable and 76.89 µs with the radial adjustment.
