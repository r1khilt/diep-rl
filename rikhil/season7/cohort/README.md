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
