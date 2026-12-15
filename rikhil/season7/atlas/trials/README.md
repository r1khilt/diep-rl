# Does Atlas improve against newer opponents?

Keep Atlas 00. On the [11,520-game confirmation](confirm.json), Factory learner
08 scored **61.42%** against **63.96%** for its own frozen pilot. The paired
difference was −2.53 percentage points with a 95% interval of −4.06 to −1.01.
Against Atlas 00 the change was −3.13 points [−4.79, −1.42]. The result
fails both promotion criteria below.

| Run | Learned score | Frozen score | Learned W / D / L |
| --- | ---: | ---: | --- |
| 00 | 64.55% | 65.52% | 904 / 51 / 485 |
| 01 | 66.01% | 59.69% | 909 / 83 / 448 |
| 02 | 63.58% | 59.31% | 906 / 19 / 515 |
| 08 | 61.42% | 63.96% | 884 / 1 / 555 |

Each learner trained for 1,500 updates of 128 games. Run 08 won only 2/240
games against each of Aurora and Facets, despite beating the stock Factory
240/240. Run 01 improved most against its own control. Selecting it after seeing
these results would require a separate test. Seeds in this set are independent
of the smaller pilot.

In the pilot, learner 08 scored 36/40 against the four stock opponents and 2/20 against Aurora
and Facets. Its original pilot also went 2/20 against those two. Both opponents
share much of their controller and produced identical aggregate records against
each entry. Treat those results as evidence about one family of opponents.

## Pilot

[The record](pilot.json) contains 480 new development games and 123,243 simulated
ticks. Each entry faced Aurora, Facets, Overlord, Factory, Spread and Ranger.
Each matchup used both seats on one start in each of standard, arena, lag,
open and physics with a 1,500 tick limit. Score is wins plus half the draws
divided by games. Each controller played 60 games on only five distinct starts.
The pilot cannot estimate variability within a condition.

| Run | Learned W/D/L | Score | Frozen W/D/L | Score |
| --- | --- | ---: | --- | ---: |
| 00 | 36/3/21 | 62.50% | 39/2/19 | 66.67% |
| 01 | 37/2/21 | 63.33% | 37/0/23 | 61.67% |
| 02 | 35/0/25 | 58.33% | 35/0/25 | 58.33% |
| 08 | 38/0/22 | 63.33% | 39/0/21 | 65.00% |

These are all four available completed 1,500-update runs. The partial run
07 stopped at 1,393 updates. Training games and the earlier 20-opponent
evaluation are excluded. Some stock matchups occurred in training.
This narrower panel deliberately weights newer controllers heavily.

## Confirmation design

Compare 08 against its own pilot and published 00 on 24 fresh starts per
condition, using both seats and all six opponents on every start. Keep
the other learners for exploratory comparisons. Report the two paired 95%
intervals for 08 from 4,000 bootstrap samples of whole starts within each
condition. Require positive lower bounds against both references to
recommend replacing 00 on this panel. A winner selected among the other
rows needs fresh replication. This panel cannot establish overall supremacy.

If improvements concentrate on stock builds, train a Factory counter with
more recent opponents and a longer horizon. Check whether short 660-tick
training rewards encourage early damage at the cost of eventual survival
by comparing matched 660 and 1,500 tick training runs at equal simulated ticks.

## Reproduce from rikhil/

The portable players file stores the final policies and their unchanged
pilots. To rebuild it from the four local training exports, run
`node season7/atlas/trials/plan.js export`. The commands below work with
the published file. Each plan prints the matching simulator command.

```sh
node season7/atlas/trials/plan.js pilot
S4_MAX_WORKERS=1 node season7/cross.js atlas-trial-pilot runs/s7/atlas-trial-pilot-in.json 1470000000 1 1500
node season7/atlas/trials/report.js pilot

node season7/atlas/trials/plan.js confirm
S4_MAX_WORKERS=1 node season7/cross.js atlas-trial-confirm runs/s7/atlas-trial-confirm-in.json 1471000000 24 1500
node season7/atlas/trials/report.js confirm
node --test test/atlas-trials.test.js
```

Raise the worker cap on a dedicated machine as allocated. Confirmation
schedules 11,520 games. Keep both records separate. Each code string
stores W/D/L in mode, opponent, start, seat order. The tests rebuild the
summary from the codes and check for missing games and seat mismatches.
