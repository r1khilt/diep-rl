# Closeout

Can Solstice convert more Spread Shot mirror draws into wins by changing
movement while its outgoing fan covers the approach? The controller keeps
Solstice running on every delivered frame. It only overrides movement.
It never receives enemy health, opponent identity, seat, seed or settings.

The [camera tracker](../helixmove/sense.js) requires a central circle and
a separated pair of smaller circles near the opposing body. The new
[phase tracker](index.js) matches a newly visible central circle to the
body in the preceding image. Time since launch estimates phase. Two
launches 14 to 18 ticks apart update the estimated cycle. A missing
launch for over 34 ticks disables the override, and skipped camera ticks
disable the tracker for that episode.

Over the next 23 ticks project both sides' visible circles under drag.
Cancel matched capacity at projected overlaps. Estimate cover from each
outgoing circle's best predicted pass near the rival's coasting body,
plus a credit for overlap and a penalty for danger near our own body.
This approximation ignores future releases and treats visible circles as
initially intact. Score nine movement directions by expected exposure,
desired movement and agreement with Solstice. The selected Turn
configuration uses only the lateral component against estimated rival
motion when the cover score reaches 0.1 and the phase is 3 through 12.
The Shift control adds eight ticks to this same phase before applying
the gate. Both require a recent launch.

## Development

* The [initial screen](screen.json) used 32 games per controller, both
  seats and 750 ticks. Pure forward pressure with avoidance converted
  Solstice's 24 draws into two wins, seven draws and 15 losses. Waiting
  for phase and cover yielded five wins, 13 draws and six losses.
* The [second screen](second.json) used 48 fresh games per controller at
  1,000 ticks. Late pressure, in phases 8 through 15, converted 37
  Solstice draws into 11 wins, 18 draws and eight losses. Its total
  score was 50.00% versus 48.96% for Solstice. Turn scored 54.17%,
  converting three draws to wins and none to losses. This selection
  involved several comparisons and needs fresh evaluation.

## Fresh 1,500-tick games

The [first confirmation](confirm.json) used 80 new starts and both seats.
Turn scored 52.50% versus Solstice at 50.63% and Shift at 46.88%. Turn
improved on Shift by 5.63 percentage points (95% interval +0.63 to
+10.63). Its change against Solstice was +1.88 (−2.50 to +6.25). Nine
of 84 baseline draws became wins and nine became losses.

The [larger panel](finish.json) used 144 more starts against Intercept and
Facets across standard, arena, physics and open. Keep Late and Turn
frozen. A separate exploratory Hybrid uses Late while the player's own
camera health fraction is at least 50% and Turn otherwise.

| Controller | Wins / draws / losses | Score | Paired change in points (95% interval) | Outcomes of 149 Solstice draws |
| --- | ---: | ---: | ---: | ---: |
| Solstice | 70 / 149 / 69 | 50.17% | Reference | 0 / 149 / 0 |
| Late | 69 / 92 / 127 | 39.93% | −10.24 (−14.58 to −6.08) | 28 / 75 / 46 |
| Turn | 59 / 179 / 50 | 51.56% | +1.39 (−2.08 to +5.03) | 17 / 119 / 13 |
| Hybrid | 89 / 120 / 79 | 51.74% | +1.56 (−2.95 to +5.90) | 30 / 90 / 29 |

Hybrid won 19 additional games and lost ten more. The win fraction rose
6.60 percentage points (0.69 to 12.50). Its change in score among
baseline draws was just +0.34 points (−3.77 to +4.67). This exploratory
win result warrants independent replication. Retain Solstice for now.
All intervals resample starts within opponent and condition 4,000 times,
keeping both seats together. Scores award half a point for a draw.
Intervals are unadjusted for multiple comparisons. The four studies
total 2,320 games and 2,460,840 simulated ticks.

## Reproduce from rikhil/

```sh
export S4_MAX_WORKERS=1
node season7/closeout/run.js
node season7/closeout/second.js
node season7/closeout/confirm.js
node season7/closeout/finish.js
node season7/closeout/report.js screen second confirm finish
node --test test/closeout.test.js
```

The scripts save new records in runs/s7. The report reads published
records. For a dedicated allocation raise S4_MAX_WORKERS to the assigned
CPU count and run `node season7/closeout/confirm.js large`. This schedules
10,240 games, adding the no-cover ablation and Late, plus Orbitals and
Breakwater opponents. Keep these new results separate. For direct use,
pass `{...Solstice,closeout:variants.Turn}` to the adapter in games.js.
This experiment is independent of the Helix movement critic.
