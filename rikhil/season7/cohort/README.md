# Cohort training

This is a training league with 48 parallel lines of descent. Only
the first cycle's training checkpoint supplies the original 36 actors,
five archived actors and ten threats. The [input builder](config.js)
takes the role, ID and controller of each training line. It appends
twelve independent specialists, including Flank, Flow, Quay and Squall.
No benchmark ranks, replacements, fixtures, hidden draws or game results
are used. The separate verification league has its own selection rules.

## How selection works

Each of 16 independent workers trains three lines. A line keeps a frozen
ancestor and up to two recent parents. A round proposes 18 candidates
including the incumbent. Candidates share eight starting layouts in both
seats, capped at 1,080 ticks. The incumbent and three challengers then
share 18 more starts at up to 1,500 ticks, again in both seats. Mutations
change continuous steering and timing controls, and where supported
transfer stat points while preserving legal classes and reload. Neural
weights are fixed. Training uses score plus a small, decreasing reward
for the difference in remaining health fractions.

For each start there is a 20% chance of sampling a class uniformly. On
35% of remaining starts, an opponent gets weight 0.08 plus the square
of one minus the recent score against it. An exponentially weighted
average of the two-seat scores for the selected candidate updates that
score. Other starts use the role of the lineage.

* Generalists sample across classes.
* Champion hunters target a short list of strong controllers.
* League hunters target other league lines and training threats.
* Class specialists target peers from their own class when available.

The full run has up to 34 rounds. A worker stops after a complete round
when its training budget runs out, then compares the last selected actor
with its original ancestor on 96 fresh starts. Both use the same opponents
and seats. Draws earn half credit with no health tiebreaker. These
comparisons use no rating updates. Their role-dependent opponent mixes
make the individual scores unsuitable for ranking across lines.

Each worker plays at most 45,216 games, including 1,152 confirmation
games. An epoch is at most **723,456 games**. The [merger](merge.js)
requires all 16 workers, checks the input digest and ordered histories,
reconstructs the fresh schedule and verifies the paired score changes.
It resamples entire starts within condition and line, with both seats
together. It reports all lines including regressions. The 95% intervals
are descriptive and there is no adjustment for selecting multiple lines.

A strictly positive score change advances the trained actor to the next
epoch. Both the incumbent and the challenger remain available as opponents.
This recycles confirmation for training, so it cannot provide independent
proof of the resulting policy's strength. Epoch three adds frozen
Breakwater, Safe, SafeStill, Flank's Direct, Current, Beacon, Forecast,
Flip and Intercept controllers. A separate evaluation must measure
transfer to other opponents.

## Run from `rikhil/`

Use a clean results directory per experiment. The full and smoke
presets have distinct seed blocks, but the same epoch output names.
The smoke check below uses a separate name and plays just 54 games.

```sh
node --test test/cohort.test.js
node season7/cohort/config.js season7/population/cycle1.json smoke
S4_MAX_WORKERS=2 node season7/cohort/train.js cohort-smoke runs/s7/cohort-2-smoke-in.json 0
node season7/cohort/config.js season7/population/cycle1.json full
```

The original full recipe has SHA-256
`a3ffa71e2e83b02f67285997aded70c884b65bdb4baf1d84ed6bd7d8100a4dfd`.
To run locally, use a separate process for each part or run them
sequentially with the following loop. The time budget can change the
number of finished generations. Keep each part's recorded round count.

```sh
for i in {0..15}
do
  S4_MAX_WORKERS=8 node season7/cohort/train.js "cohort-2-$(printf '%02d' "$i")" runs/s7/cohort-2-full-in.json "$i"
done
node season7/cohort/merge.js 2 full
```

For cloud training, the following alternative prepares a self-contained
package and checks the spending estimate offline. The example batch ceiling
is $17 and its cumulative local project limit is $100. The [launcher](../cloud/README.md)
reads the limits from the plan. The cumulative limit includes past and
pending batches. No worker is created by either command below.

```sh
node season7/cohort/pack.js 2
python3 -B season7/cloud/launch.py cohort-2-plan.json --check
```

The initial cloud batch mixed this recipe with other jobs. The standalone
plan uses the same training inputs. Merge the collected outputs as above.
The merger saves both the report and the next training input under
`runs/s7/`. Run the next epoch with its new epoch number and input.

## New opponents for epoch 3

The epoch 2 merger adds five frozen opponents to the earlier reinforcements. Windrose and Haven 2 play Spread Shot at speed 7. Plain0 moves the speed points into durability and retains the Windrose controller. Kitehawk and School play Factory with different pursuit policies. These five join the champion pool only when present in the frozen input. They do not change the epoch 2 opponent sampling or confirmation schedules. The 48 training lineages and original training threats remain in the population.

With the completed merge and its stored input, prepare two packages of eight islands each. Each island can simulate at most 45,216 games, and the entire epoch at most 723,456. The following commands are offline.

```sh
node season7/cohort/pack.js split 3 135
python3 -B season7/cloud/launch.py plan135.json plan136.json --check
```

The optional final argument after the first plan number sets the cumulative project estimate limit in US dollars. It defaults to 100. The batch estimates each have an $8.50 limit. Use unused plan numbers and check past spending and other reservations before launching. The generator rejects existing packages, plans and outputs. Each package contains the training input and isolated simulator code.

## Epoch 2 results

All 16 islands finished all 34 rounds. The [portable archive](epoch-2.json) covers **723,456 games** and 375,466,938 simulator ticks. In the confirmation stage, challengers recorded 4,279 wins, 3,615 losses and 1,322 draws. Parents recorded 3,799 wins, 4,566 losses and 851 draws. There were 4,608 starting layouts with both seats per arm. The absolute score change uses half a point per draw.

| Role | Parent score | Challenger score | Difference in percentage points with paired 95% interval |
|---|---:|---:|---:|
| Generalist | 55.79% | 61.05% | +5.25 [3.67, 6.90] |
| Champion hunter | 33.53% | 37.57% | +4.04 [2.34, 5.69] |
| League hunter | 49.28% | 57.23% | +7.94 [6.25, 9.59] |
| Class specialist | 44.75% | 58.57% | +13.82 [11.85, 15.73] |
| All 48 lines | 45.84% | 53.60% | +7.76 [6.87, 8.61] |

The 39 positive comparisons advanced. Nine kept their parents. The next training pool has 48 active slots, ten retained threats, 27 fixed slots and 35 archived opponents. Multiple slots can point to the same controller. The same confirmation results determined migration and cannot validate the new league independently.

The [archive reader](archive.js) uses only the original training checkpoint, frozen specialist weights and these 16 recorded histories. It checks the actor hashes, reconstructs the opponent order for both seats of each confirmation, verifies the results and regenerates the next input. The archive stores selected weights and per-round training summaries. It omits private deployment logs and unselected mutation candidates.

```sh
node season7/cohort/archive.js verify 2
node season7/cohort/archive.js prepare 2
node --test test/cohort.test.js
```

The second command reconstructs the next training recipe under `runs/s7/` with SHA-256 `505793dfed9482f5f6044062fd23e9007e7136829851f331d80a91c3d3c3f19d`. It checks any existing file before using it. To make a new archive from your own complete set of shards, run `node season7/cohort/merge.js 2 full` and `node season7/cohort/archive.js export 2` in a scratch checkout with a fresh output path.

## Epoch 3 results

The [third archive](epoch-3.json) covers all 16 islands, 723,456 additional games and 418,254,413 ticks. Each line completed 34 rounds. The 48 parents and challengers played both sides of 4,608 confirmation starts. Of the 9,216 games per arm, the parents won 3,997, drew 1,429 and lost 3,790. The challengers won 3,981, drew 1,661 and lost 3,574. The score improved by 1.09 points, mainly from fewer losses. These are comparisons within the training league. The opponent distribution changed since epoch 2.

| Role | Parent | Challenger | Difference in percentage points with paired 95% interval |
| --- | ---: | ---: | ---: |
| Generalist | 57.16% | 58.29% | +1.13 [−0.48, 2.71] |
| Champion hunter | 34.81% | 37.07% | +2.26 [0.78, 3.71] |
| League hunter | 54.86% | 55.34% | +0.48 [−1.06, 1.98] |
| Class specialist | 57.66% | 58.14% | +0.48 [−1.09, 2.06] |
| All lines | 51.12% | 52.21% | +1.09 [0.30, 1.84] |

Twenty-nine challengers advanced. The next bank includes 48 active lines, 80 archived policies and 33 frozen anchors. These commands check both migrations and reconstruct the fourth training input without cloud access.

```sh
node season7/cohort/archive.js verify 3
node season7/cohort/archive.js prepare 3
node --test --test-concurrency=1 test/cohort.test.js test/cohort-transport.test.js
```

The fourth input has SHA-256 `efffd4ad1d032d093121194436c6514f632f888fae173a0ba0ee9905e075ec28`.

## Opponents and camera delivery for epoch 4

After epoch 3 the merger adds six frozen policies to the opponent bank. Vortex, Halo, Strand, Tortoise, Auriga and Lumen join the earlier anchors. They cannot displace any of the 48 mutable lineages. Champion hunters draw from a pool including these policies, Breakwater, Direct, Flank, School and Haven 2 on 65% of draws that reach their role-specific branch. Broad class coverage and loss-prioritized sampling remain in place.

The original six simulation settings remain available. Epoch 4 adds half, near, lag3, lag7, thin, burst, loss and uneven delivery. Workers receive immutable opponents once per island and use indices during ranking, avoiding a copy of each large model for each game. The paired confirmation schedule uses the same new settings as the ranking rounds. Earlier schedules remain reproducible.

The two tests above check the archives, parity with the original simulator and both seats on all 14 feeds. To run locally after preparing the fourth input, substitute epoch number 4 for 2 in the full recipe above.

## Epoch 5 training plan

After epoch 4 the merger will freeze eight more opponents. Helios Press, Helios Monte, Helios Five, Zenith, Juno, Azimuth Linear and Azimuth cover three Spread Shot builds. Corona adds a Factory specialist. All eight enter the champion hunters' recent pool alongside the previous eleven. The original 48 lines and the archive migration rules stay in place.

The next training schedule draws from 19 settings. On five of them only the candidate faces delayed commands, frame loss or jitter. The opponent retains normal timing in either seat. All ranking and confirmation games still swap seats. Because the training distribution changes, compare a challenger with its own parent on identical starts within the epoch. The confirmation scores select parents for subsequent training.

Rebuild the training input with `node season7/cohort/merge.js 4 full` after completing all 16 islands. The two tests above verify the previous input hash and replay the 19 feeds against the ordinary duel and timing adapters.
