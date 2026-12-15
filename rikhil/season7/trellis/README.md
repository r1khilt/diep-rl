# Trellis

Trellis keeps Orrery running underneath a learned choice of movement and
tracking rules for irregular views of enemy traps. The choice comes from
paired experiments on a small set of hand-designed options. This is a
tabular policy selected by score, with no neural updates. None of the
opponent names, server health, transport conditions or seeds reach the bot.

The observer requires two skipped intervals, repeated triangle observations
and at least two triangles observed close to the visible opponent, which
can be two observations of the same triangle. A centered triple release or
large release detected by Bramble returns control to the original pilot.
The first eligible response uses the sizes and shapes of other objects
seen so far. Ordinary and Auto evidence select the Fast option.
Gunner and other large signatures retain Orrery. Subsequent corrections
require continuing evidence, recent body tracking and an active shot.
Tracking and timers advance at most once per delivered frame.

## Selection

1. Eight options and the pilot played 192 games each. Fast scored 180
   points, the best of the eight, against 139 for Orrery. The screen
   suggested a more aggressive response to Auto signatures.
2. The unrestricted and selective options faced the pilot on new starts,
   including four more mutations of each rival. The unrestricted rule
   lost 6.25 percentage points against Gunner Trapper. The selective
   version left that matchup unchanged and improved the overall score
   from 81.07% to 95.57%. Fast outscored the aggressive option against
   Auto Trapper. The final combination keeps the selective gate and uses
   Fast for both allowed signatures.
3. The initial control panel covered 44 additional classes. For each
   exploratory rule, nine terminal records changed among 1,056 games.
   All nine were Tri-Trapper. The release check does not recognize every
   three-way launch on intermittent views. The subsequent panel includes
   this class explicitly and also covers Mega Trapper.

## Frozen confirmation

Thirty additional policies, five mutations per class, faced both players
over 14 conditions and eight starts per opponent and condition in both
seats. Each duel lasts at most 1,500 ticks. Scores give half credit to
draws. Intervals resample starts 4,000 times within opponent and condition,
keeping the two seats together.

| Slice | Orrery W/L/D | Trellis W/L/D | Score gain, percentage points [95%] |
| --- | ---: | ---: | ---: |
| Four initial classes | 4,042 / 388 / 50 | 4,383 / 84 / 13 | +7.20 [6.64, 7.77] |
| Tri-Trapper and Mega Trapper | 2,135 / 103 / 2 | 2,175 / 63 / 2 | +1.79 [1.29, 2.32] |
| All six | 6,177 / 491 / 52 | 6,558 / 147 / 15 | +5.39 [4.96, 5.81] |

The overall score rose from 92.31% to 97.70%. Trellis turned 351 losses
and 40 draws into wins. Seven wins became losses and three became draws.
The largest gain was in the burst condition with 461 wins versus 340
out of 480 games. Five regular-delivery modes had no changed outcomes or
tick counts. On the six conditions added after selection, the aggregate
gain was only 0.14 points. All opponents share ancestors with the search
field. These estimates condition on the specific opponents.

## Reproduce

Run in order from rikhil. The four studies use 24,096 games in total.
The verification screen and the final comparison have distinct seeds.
The published evidence can be checked without rerunning the simulations
with the last two commands.

```sh
export S4_MAX_WORKERS=1
node season7/trellis/study.js run
node season7/trellis/check.js verify run
node season7/trellis/check.js controls run
node season7/trellis/check.js confirm run
node season7/trellis/archive.js export
node season7/trellis/archive.js
node --test test/trellis.test.js
```

Use the Hybrid export from recipe.js with createAgent for standalone play.
The Cover configuration retains an unused opening field for reproducible
screen hashes. The actual steering function reads open.
