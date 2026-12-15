# CompassAim

This is a full-information contextual bandit with three actions. It commits once per game to Solstice's learned Glint forecast, Glint's coast forecast, or the underlying Polar command. All three have the same build. The controller advances Polar once per delivered frame and shares that command with both Glint trackers. The first frame in which either tracker changes it defines the context. All earlier commands are identical, and only the selected tracker advances afterward. Glint permanently rejects certain hostile silhouettes. If this happens before the decision, CompassAim stays on Polar.

The 38 inputs include density, estimated speed, radial symmetry of incoming rounds, visibility history, relative range, body velocity, frame gaps, and disagreement between the three proposed aim directions. Only rounded camera observations, the public arena size and the pilot's own proposals enter the policy. Class, seed, seat, transport label, opponent parameters and final health never enter the context.

## Counterfactual fitting

For each start and seat the collector runs the learned expert with both alternatives in shadow until the first disagreement. It then completes that game and independently replays the two other frozen policies from the same start. When neither alternative ever diverges, the first result holds for all three and the collector skips the redundant games. These games count toward every score and do not enter the fit. A deterministic selector's score on this table is exact for the simulator. The evaluator also reruns examples of each choice and checks final health, ticks, result and prefix context.

Two ridge regressions predict paired gains over Solstice. Each target is the difference in terminal points plus an optional difference in normalized health margins. The intercept is unpenalized. Regression uses raw bounded features and a penalty scaled by active games. The development grid compares 21 or 38 terms, three penalties, two health weights, and two minimum gains for switching. Selection ranks the paired score gain minus half its layout-level standard error. The margin and penalty are regularizers. They do not guarantee improvement. The published intervals resample starts inside fixed opponent and mode cells, keeping both seats together.

The public Wild first wave supplies 15 classes. Training alternates the original policies with deterministic mutations. Development and test use separate, fixed mutations per class and disjoint start blocks. The loader rejects incomplete shards, repeated policies across partitions and mismatched job metadata. Held-out policies still share the Wild controller. The transfer result is conditional on that family.

## Reproduction

Run from rikhil with normal simulator dependencies. Each shard is a single CPU process. Use all shard indices starting at zero and collect their runs/s7/compassaim-*.json files in the same directory. The arguments to roll.js are phase, replicate (0–8), starts per opponent and mode, shard index, shard count, and tick limit. Each replicate has separate seeds. A given phase and replicate overwrite the corresponding shard filenames. Keep an experiment's files together.

```sh
for i in 0 1; do
  node season7/compassaim/roll.js train 0 6 "$i" 2 1000
  node season7/compassaim/roll.js dev 0 3 "$i" 2 1500
done
node season7/compassaim/fit.js 0 2 2
for i in 0 1; do
  node season7/compassaim/roll.js test 0 6 "$i" 2 1500
done
node season7/compassaim/evaluate.js 0 2
node season7/compassaim/cost.js 0
node --test test/compassaim.test.js
```

For a larger independent replicate, distribute the 32 indices across available hosts. The maximum is 92,160 training games, 11,520 development games and 23,040 test games. The actual count excludes redundant rollouts. Fit and evaluation run once on the collected shards. Run cost.js on one quiet host. It times construction-free inference on shared Aurora trajectories, with a warm-up pass, rotating order and six measured passes per policy.

```sh
for i in $(seq 0 31); do
  node season7/compassaim/roll.js train 1 128 "$i" 32 1500
  node season7/compassaim/roll.js dev 1 16 "$i" 32 1500
done
node season7/compassaim/fit.js 1 32 32
for i in $(seq 0 31); do
  node season7/compassaim/roll.js test 1 32 "$i" 32 1500
done
node season7/compassaim/evaluate.js 1 32
node season7/compassaim/cost.js 1
```

Wrap the frozen Polar agent with the learned Solstice configuration. The branch must precede ordinary Glint dispatch. No shared dispatch is modified by these scripts.

```js
const compassAim = read('runs/s7/compassaim-model-0.json').model
const actor = createCompass({...solstice, compassAim}, side, createAgent(polar, side))
```

### Multi-host worker entry

For seven hosts the local recipe generator materializes one role input per phase and shard. The cloud entry imports engine.js without loading Wild's auxiliary archives. Bundle compassaim/shard with the standard standalone simulator pack and each host's generated runs/s7/compassaim-cloud-…-in.json file. The packager includes models/polar.json and models/solstice.json explicitly. Loading these pilots by path puts them outside the static import graph. On each host run one shard at a time. The worker pool caps at 14 and defaults to two. It writes partial snapshots with done=false and a final done=true, usage.jobs and usage.ticks. The local unpacker verifies the config digest and completion. The fitter verifies the schedules, outcomes and accounting.

```sh
node season7/compassaim/cloud.js prepare train 1 128 7
node season7/compassaim/cloud.js prepare dev 1 16 7
# On host 0. Use the corresponding index on hosts 1 through 6.
S4_MAX_WORKERS=14 node season7/compassaim/shard.js compassaim-cloud-train-1-0
S4_MAX_WORKERS=14 node season7/compassaim/shard.js compassaim-cloud-dev-1-0
# After retrieving all seven result files per phase
node season7/compassaim/cloud.js unpack train 1 128 7
node season7/compassaim/cloud.js unpack dev 1 16 7
node season7/compassaim/fit.js 1 7 7
node season7/compassaim/cloud.js prepare test 1 32 7
# On host 0, likewise for the other indices
S4_MAX_WORKERS=14 node season7/compassaim/shard.js compassaim-cloud-test-1-0
# After retrieval
node season7/compassaim/cloud.js unpack test 1 32 7
node season7/compassaim/evaluate.js 1 7
```

This is an alternative to the single-process sharding recipe above. Both examples use replicate 1. Do not combine different shard counts in the same phase.

The compact matched array in the evaluation file follows the complete test schedule from jobs('test', replicate, startsPerCell, 0, 1). Each row contains the chosen arm index followed by the three terminal results in Solstice, coast, Polar order. An index of -1 and one result indicate identical commands for the entire game. Each terminal result is -1, 0 or 1. No server HP enters the published choice record.

## Local pilot, replicate 0

The [frozen selector and matched results](pilot.json) use 21 inputs, ridge penalty 0.05, terminal points only, and a 0.015 switch margin. Selection gained 0.90 percentage points on development. The independent test covered 15 changed opponents, eight environments, six starts per cell and both seats.

| Policy | Wins | Losses | Draws | Points per game | CompassAim gain, percentage points with 95% paired interval |
|---|---:|---:|---:|---:|---:|
| Solstice | 1,295 | 40 | 105 | 93.58% | +1.67 [1.01, 2.33] |
| Coast | 1,295 | 22 | 123 | 94.20% | +1.04 [0.31, 1.74] |
| Polar | 1,043 | 292 | 105 | 76.08% | +19.17 [17.60, 20.73] |
| CompassAim | 1,324 | 21 | 95 | 95.24% | — |

CompassAim selected learned aim 699 times, coast 466 and fallback seven. On 268 games the experts never disagreed. Against Booster, CompassAim recovered 10 points over Solstice but missed another five available from always coasting. Against Penta Shot, the selector retained Solstice's full 6.5-point lead over coast. These per-class observations are exploratory. The uncertainty estimates cover layout variation with the opponent list fixed. A larger run is needed to assess sensitivity to which policies were drawn.

Training consumed 3,802 games and 1,718,832 ticks. Development consumed 1,886 games and 880,163 ticks. Test collection consumed 3,784 games and 1,837,659 ticks. That is 9,472 actual simulations and 4,436,654 ticks before 16 exact replay checks (7,678 ticks). Test comparisons reuse the recorded potential outcomes for 1,440 paired cases. There was no fourth full rollout for each case.

The [timing run](cost.json) measured 4,027 delivered frames on 20 common streams. Median process CPU per frame was 74.95 microseconds for CompassAim, 77.70 for Solstice, 74.24 for coast and 69.09 for Polar. CompassAim wall time was 26.71 microseconds at the median and 258.29 at p95. Timings exclude construction. Differences of a few microseconds should be treated as noise on this shared machine.

## Larger independent replicate

The seven-shard recipe above completed all three phases. The [published
model and matched outcomes](replication.json) include 80,496 training,
10,188 development and 20,196 test simulations for **110,880 games and
56,065,056 ticks**. The evaluator also replayed 16 cases covering all
choices, including four inactive cases. These checks added 6,624 ticks
and are excluded from the game count.

The selector chose between the forecasts after their first disagreement.
It used all 38 features with ridge penalty 0.05, a normalized health term
weighted 0.14 during training, and a zero switch margin. Test starts,
opponent variants and the three action choices were paired across all
four comparisons. Each policy received 7,680 scores on 3,840 starts.

| Policy | Wins | Losses | Draws | Score | CompassAim advantage, pp |
| --- | ---: | ---: | ---: | ---: | ---: |
| CompassAim | 6,918 | 171 | 591 | 93.93% | — |
| Coast | 6,763 | 171 | 746 | 92.92% | +1.01 [0.77, 1.26] |
| Solstice | 6,817 | 306 | 557 | 92.39% | +1.54 [1.11, 1.96] |
| Polar | 5,485 | 1,419 | 776 | 76.47% | +17.45 [16.76, 18.13] |

CompassAim chose Coast in 4,179 games, Solstice in 2,044 and Polar in
35. In 1,422 games the three experts made the same commands. The 95%
intervals resample paired starts separately within opponent and condition.
These results measure the Solstice pilot. They do not show whether the
same forecast improves a newer controller with overlapping corrections.

Run `node season7/compassaim/archive.js` to verify all published scores
from the compact cases. Run it with `export` after reproducing the
seven-shard evaluation to regenerate the archived report.
