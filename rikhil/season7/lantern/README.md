# Lantern · when to release Vortex against Penta Shot

**Keep Vortex unchanged.** Waiting helped against the [first-wave pilot](http://127.0.0.1:8765/studies.html?study=lanternfixed), but the gain disappeared across [eight fresh mutations](http://127.0.0.1:8765/studies.html?study=lanternrepeat). A separate damage guard finished without losses on a [small four-opponent panel](http://127.0.0.1:8765/studies.html?study=lanternablate) at the cost of many draws.

## Motivation

Development data showed a sharp trade-off. In Sundial fans, Rapid 5 converted 267 of Five's 384 draws to wins and 94 to losses. It also lost 45 previously won games. In exchange the corresponding counts were 37, 19 and 18. On fans, Rapid 5 lost 62 of 192 clean games versus one of 192 jitter games. In Gannet first, the Neural arm scored 13 wins, one draw and two losses against Penta Shot versus Rapid 5's 10 wins and six losses. The sibling panels had Vortex at 182/0/10 versus Rapid 5 at 164/0/28 across native and settled together. These two views share starts. No sibling games enter the new estimates.

## Controller

Use the released models/vortex.json. Tap its underlying pilot immediately before Trim and Luff. Keep the full controller running, returning the tapped command during a veto. Require two observations of equidistant radius-14 pairs near the opposing circle with angular widths near 45 and 90 degrees within 64 ticks. Any observed delivery gap over one tick permanently disables the veto. Release when the opponent is visible at or after 420 ticks from the first delivered living frame. No opponent label, opponent health, time limit or transport profile enters the controller.

The screen used 72 games per arm against four mutations across center, open and clean. Rank six alternatives by score with an extra 0.2 penalty per loss. Waiting 420 ticks scored 61/7/4 versus Vortex at 53/3/16. The screen is optimistic.

## Fresh results

Scores use wins plus half of draws. Intervals resample paired starts within each opponent and mode 4,000 times and condition on these panels. All games have a 1,500 tick limit. Columns show wins/draws/losses.

| Panel | Vortex | Lantern | Change in percentage points, 95% interval |
|---|---:|---:|---:|
| Eight mutations, center/open/clean | 194/19/27 | 188/28/24 | −0.63 [−5.42, +4.17] |
| First-wave, 14 conditions | 182/7/35 | 189/11/24 | +4.02 [+0.67, +7.37] |
| Four more mutations, center/open/clean | 55/2/15 | 55/8/9 | +4.17 [−2.78, +11.11] |
| Other classes, center/open/clean | 76/1/1 | 76/1/1 | 0 |

On the eight mutations, Lantern reduced losses by tick 350 from four to zero and wins by tick 350 from 82 to seven. P6 alone went from 21 wins to 11. Both seats of one Triple Shot start triggered the veto in the controls, changing finish times but preserving wins.

The four-mutation ablation found that permanently vetoing after detection scored 35/37/0. Timed release converted 23 draws to wins and six to losses, also losing three previously won games. The increase over permanent veto was 7.64 points [0.69, 14.58]. Requiring at least 55% own health and cancelling after a hit of at least two percentage points, with a 60-tick cooldown, scored 40/32/0. This converted 10 of the permanent veto's draws into wins and five wins to draws. It tied Vortex on score. A zero observed loss count in 72 games does not establish safety.

## Reproduce

From rikhil/ run `sh season7/lantern/recipe.sh` to regenerate the records, selected parameters, report, timing and tests using one CPU worker. The recipe overwrites this experiment's outputs. Schedules, mutation seeds and bootstrap seeds are in 2143500000–2143999999. [Report](report.json) grids index reference rows and candidate columns in win, draw, loss order. The 1,876 games and 1,357,407 ticks exclude timing, smoke and test replays. Seven rounds on 6,330 delivered Vortex frames measured median CPU time of 106.81 µs/frame for Vortex and 108.89 for Lantern.
