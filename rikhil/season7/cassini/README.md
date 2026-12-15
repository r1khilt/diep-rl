# Cassini tests movement under camera delay

The bot remembers which commands it sent. At each delivered frame it estimates delay from its own visible fan and replays the part of the input queue that it can no longer change. A small recursive least-squares model predicts the error of that replay. It shares weights across spatial axes and updates only on a delivered frame at exactly the predicted tick. Missing observations provide no label.

The [movement planner](planner.js) considers eight directions and a coast, with a second choice six ticks later when threats are nearby. It projects up to 81 paths and discounts incoming objects only after predicted contact with a friendly one. It can change movement after recognizing a mirror from the camera. Aim, firing and build stay with the pilot. The distance and timing controls are fixed before the match.

## Predictions

[Mirror traces](mirrors.json) from 14 evolving opponents supplied 12,859 forecasts. Errors below are mean Euclidean distances in camera pixels. The [mixed roster](varied.json) added 13,053 forecasts. The same Press playbacks supplied all four estimators. Individual forecasts within one game are correlated.

| Feed | Constant velocity | Aster | Input replay | Replay and online fit |
| --- | ---: | ---: | ---: | ---: |
| Mirrors, lag 3 | 3.62 | 1.87 | 2.31 | 2.28 |
| Mirrors, lag 8 | 12.11 | 4.51 | 4.33 | 4.11 |
| Mirrors, lag 10 | 12.47 | 4.30 | 3.76 | 3.45 |
| All mirror traces | 8.20 | 3.26 | 3.40 | 3.27 |
| All mixed traces | 10.42 | 4.13 | 4.56 | 4.17 |

## Duels

The first test used five of the evolving mirrors with delay applied only to the candidate. Cassini scored 15.00% against Press at 17.50% in 40 games per arm. On [nine other pilots](repeat.json) at eight ticks of delay, Cassini won three and lost 69, scoring 4.17%. Press won six, drew three and lost 63, scoring 10.42%. A lower position error did not lead to stronger play.

[Irregular streams](uneven.json) gave a different result. GapsOuter aims for a larger separation and can intervene on interrupted streams. It scored 45.00% against Press at 25.00% in 60 games each. In the [follow-up](confirm.json) on the nine other pilots it won 26, drew 58 and lost 60, scoring 38.19% against Press at 30.21%. The paired gain over Press was 7.99 percentage points, with a 95% bootstrap interval over opponents of 3.82 to 13.19. Strand still scored 38.89%. GapsOuter largely recovered points by drawing.

Across five timed passes over 4,292 frames, median CPU cost was 342 µs for the base controller and 387 µs for Cassini. The forecasts and timing replays are excluded from the match totals.

## Larger tests of the input queue

Fourteen evolving mirror opponents played six delays in both seats. A draw counts as half a win. Intervals resample starts with both seats paired. Each row uses separate starts.

| Timing | Games per arm | Press | Cassini | Change in points with 95% interval |
| --- | ---: | ---: | ---: | ---: |
| [Candidate alone](league.json) | 1,344 | 10.90% | 8.26% | −2.64 [−3.98, −1.34] |
| [Both players](replication.json) | 1,008 | 96.87% | 94.35% | −2.53 [−3.57, −1.54] |
| [Candidate alone, follow-up](queue.json) | 1,680 | 11.01% | 7.44% | −3.57 [−4.82, −2.35] |
| [Both players, follow-up](both.json) | 1,680 | 96.93% | 94.35% | −2.59 [−3.30, −1.88] |

On the first one-sided schedule, the simpler Control scored 15.55% with 60 wins, 298 draws and 986 losses. Press had 71 wins, 151 draws and 1,122 losses. The large effect of equalizing the players' timing makes it important to keep the two schedules separate. The standard Cassini planner loses ground in all four comparisons.

## Reproduction

From `rikhil/` with Node 26.5, use the following commands to check the committed measurements.

```sh
node season7/cassini/measure.js report mirrors varied
node season7/cassini/recipe.js report first repeat paired uneven confirm control
node season7/cassini/recipe.js report league replication queue both
node --test --test-concurrency=1 test/cassini.test.js
```

To regenerate on a fresh checkout, change `report` to `run` and set `S4_MAX_WORKERS=1`. Run `node season7/cassini/recipe.js cost` for timing. Host and runtime can affect trajectories and costs.
