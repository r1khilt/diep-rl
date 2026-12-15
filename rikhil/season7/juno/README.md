# Juno

Juno combines [Helios Press](../helios/), the [Rollout](../rollout/) trap response and [Cinder Learn](../cinder/). It keeps a single legal speed-two Spread Shot build. Each component reads the same delivered camera. No layer sees an opponent name, feed label, simulator state or match limit.

## Larger comparisons

On the [48 stock classes](classic.json), seven pilots played 3,840 games each on five full-rate settings. Juno won 3,608, drew 130 and lost 102 for 95.65%. Press won 3,547, drew 151 and lost 142 for 94.34%. The gain was 1.32 percentage points with a paired-start 95% interval of 1.08 to 1.56. Only Trapper, Overtrapper, Tri-Trapper and Auto Trapper changed terminal records. Resampling whole classes gave a wider interval of 0.03 to 3.67 points. Zenith scored 95.60% and differed from Juno only against Auto Trapper. These are stock simulator opponents.

Each schedule plays both seats. Scores count a win as one and a draw as half. The Gunner Trapper and Auto Trapper schedules test different skills. All four comparisons use a 1,500-tick limit.

| Opponents and settings | Games per player | Press | Juno | Other result |
| --- | ---: | ---: | ---: | --- |
| [Five evolving Auto Trappers, 22 settings](duel.json) | 2,640 | 95.42% | 95.95% | Late scored 95.44% |
| [24 Trapper variants, nine settings](traps.json) | 2,592 | 94.33% | 97.99% | Track scored 98.01% |
| [16 Gunner Trappers, 17 timing shifts](gunner.json) | 5,440 | 95.09% | 98.60% | Linear scored 98.60% |
| [16 Gunner Trappers, full rate](steady.json) | 2,880 | 99.36% | 99.36% | Full scored 99.32% |

Against the five evolving Auto Trappers, Juno had 2,443 wins, 180 draws and 17 losses. Late had 2,484 wins, 71 draws and 85 losses. The extra wins came with a substantially higher loss rate. Against Gunner Trappers with timing shifts, Linear lost 36 games, Juno lost 44 and Press lost 224. This leaves little evidence that the extra forecast complexity improves on Linear for that group.

Run `node season7/juno/recipe.js report classic duel traps gunner steady` to see the full comparisons and intervals.

The base pilot uses a shared camera encoder. The trap response checks for triangular traps. Balance can replace the ordinary move with Range after observing both the trap and a circular shot at full frame rate. The Late variant waits until tick 600 before closing. Cinder Learn independently adjusts aim after recognizing a Gunner Trapper on a stream with gaps.

## First comparisons

Every comparison plays both seats of each layout. A win is one point and a draw is half a point.

| Five stock Trapper classes, four settings | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Helios Press | 109 | 3 | 8 | 92.08% |
| Juno Traps | 114 | 3 | 3 | 96.25% |
| Juno Aim | 109 | 4 | 7 | 92.50% |
| Juno | 114 | 4 | 2 | 96.67% |

The two-by-two comparison suggests that most of the change on this panel comes from the trap response. Only one of these classes is a Gunner Trapper.

| Five evolving Auto Trappers, five settings | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Helios Press | 123 | 24 | 3 | 90.00% |
| Zenith | 113 | 36 | 1 | 87.33% |
| Juno Track | 113 | 35 | 2 | 87.00% |
| Juno Safe | 129 | 17 | 4 | 91.67% |
| Juno Late | 136 | 10 | 4 | 94.00% |
| Juno | 128 | 20 | 2 | 92.00% |

Juno Late converted 15 of Press's 24 draws to wins and one to a loss. Two Press losses became wins. Two wins became losses and two became draws. Its gain of four percentage points has a 95% bootstrap interval from 1.00 to 7.00 over paired starts and from −0.33 to 9.00 over opponents. Five evolving pilots are too few to establish a general advantage. Juno kept all 123 Press wins as wins or draws.

## Broader and second simulator checks

Across 48 evolving opponents, with one ordinary and one candidate-only delay setting, Juno won 253, drew 89 and lost 42. Its 77.47% score was 0.26 points above Press, with a 95% paired interval from −0.52 to 0.91 points. Strand scored 74.61%. This small difference between Juno and Press does not resolve which is stronger overall.

In the [sibling simulator](../plover/CIRRUS.md#second-simulator), five evolving Auto Trappers and five representative Trapper classes each played four layouts in both seats. On the native camera, Juno Late won 79 and drew one while Press won 75, drew three and lost two. Their scores were 99.38% and 95.63%. Juno scored 98.13%, Linear 96.88% and Hidden 97.50%. The settled camera produced the same aggregate scores on the same starts. Six of the ten opponents were Auto Trappers, so treat this result as matchup-specific.

## Retest on fresh starts

In [400 more primary-simulator games per pilot](late.json) against five evolving Auto Trappers, Press won 322, drew 71 and lost seven. Juno won 324, drew 73 and lost three. Juno Late won 353, drew 27 and lost 20. Late's +2.25 percentage points against Press had a paired-start interval of +0.12 to +4.38. The opponent interval was −0.37 to +4.50. Against shared burst loss, Late lost eight out of 80 and Juno lost two. When only the candidate lost frames, Late won 79 out of 80 and Juno won 64.

The extended sibling replay used 24 fresh starts in both seats per opponent, a limit of 2,250 ticks and the same ten Trapper opponents as the first comparison. The cameras share the same 480 layouts and seats per arm and returned identical aggregate scores.

| Pilot | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Press | 466 | 13 | 1 | 97.19% |
| Juno | 476 | 3 | 1 | 99.27% |
| Juno Late | 475 | 5 | 0 | 98.96% |

The difference between Juno and Press was concentrated in Gunner Trapper and Tri-Trapper. Their scores on the six Auto Trappers were equal. This sample does not establish a gain for every class.

## Gunner Trapper and local play

Against 16 generated Gunner Trapper pilots on four settings, Press won 230, drew nine and lost 17 for 91.60%. Juno won 240, drew 15 and lost one for 96.68%. A linear forecast won 248, drew seven and lost one for 98.24%. The hidden-target correction won 245, drew 11 and lost none for 97.85%. The latter two differ by a single point across 256 games each. [Inspect the results](sight.json).

The [timing replay](cost.json) covered 13,033 common camera frames and five passes. Median CPU times were 233 µs per frame for the reference Press, 212 for Juno, 218 for Juno Late and 210 for Juno Linear. Juno uses the shared encoder. Timing depends on the host and the replay mix.

Run `npm run arena` from `rikhil/` and choose a matchup.

| Room | Your class | Bot feedback |
| --- | --- | --- |
| [Juno](http://127.0.0.1:8090/play/juno/) | Same Spread Shot build | Full rate |
| [Juno Late](http://127.0.0.1:8090/play/junolate/) | Auto Trapper | Full rate |
| [Juno Linear](http://127.0.0.1:8090/play/junolinear/) | Gunner Trapper | Alternate frames, two ticks of input delay |
| [Juno Hidden](http://127.0.0.1:8090/play/junohidden/) | Gunner Trapper | Alternate frames, two ticks of input delay |

## How far the improvement travels

The scores below use fresh paired starts, with opponents weighted equally. The last column is the paired change in percentage points with a 95% interval from resampling starts within each opponent and setting.

| Schedule | Games per pilot | Press | Juno | Juno wins / draws / losses | Change |
| --- | ---: | ---: | ---: | ---: | ---: |
| [48 stock classes, nine settings](open.json) | 5,184 | 94.07% | 94.50% | 4,832 / 134 / 218 | +0.43 [0.28, 0.61] |
| [48 evolved pilots, five full-rate settings](league.json) | 3,840 | 92.90% | 92.94% | 3,403 / 332 / 105 | +0.04 [−0.13, 0.21] |
| [48 generated pilots, nine settings](altered.json) | 5,184 | 95.40% | 97.07% | 4,978 / 108 / 98 | +1.67 [1.39, 1.96] |

The gain depends on the roster. Five of the twelve generated classes are Trappers. On [6,912 additional games per arm](control.json) against those variants, the trap response alone gained 1.13 points over Press and the aim forecast alone gained 0.31. Combined they gained 1.44 points. Against the evolved pilots, Press and Juno are too close to distinguish.

## Reproduction

From `rikhil/`, use Node 26.5 and the checked-in models. Run these commands to verify the panels and play a short simulated mirror.

```sh
node season7/juno/recipe.js report components heavy sight evolved late
node season7/juno/recipe.js report open league altered control
node season7/juno/away.js report trial HeliosPress Juno JunoLate JunoLinear JunoHidden
node season7/juno/away.js report replay HeliosPress Juno JunoLate
node season6/play.js 2009602300 HeliosPress arena 0 15 Juno
node --test --test-concurrency=1 test/juno.test.js
```

To repeat the simulations in a clean checkout, set `S4_MAX_WORKERS=1` and replace `report` with `run`. Run `node season7/juno/recipe.js cost` to measure CPU costs on shared frames.
