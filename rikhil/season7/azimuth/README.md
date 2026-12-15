# Azimuth Linear against Helios Press

The [initial speed-seven study](../meridian/azimuth/) selected the linear movement forecast for follow-up. This experiment freezes those decisions, puts both builds into the regular duel dispatcher and tests fresh starts. Each layout is played twice, swapping seats. Scores give one point for a win and half a point for a draw.

## Direct games

The [direct schedule](direct.json) contains 192 games. Half are self-play controls. The other half pit Linear against Press in three arenas for up to 3,000 ticks each. Both players receive every frame. These are the competitive outcomes, always from Linear's perspective.

| Scheduled opponent | Linear wins | Draws | Linear losses |
| --- | ---: | ---: | ---: |
| Press, 24 starts | 46 | 1 | 1 |
| Linear, 24 different starts | 40 | 5 | 3 |
| Combined | 86 | 6 | 4 |

The combined score is 92.71%. Each controller's self-play score was 50%, as expected from paired seats. The dashboard also shows a panel average including those self-play games. Use the competitive rows above for the direct matchup.

The [shorter rematch](challenge.json) gives each pilot 320 new games against Press, using five full-rate settings and a 1,500-tick cap. Linear had 123 wins, 182 draws and 15 losses for 66.88%. Learned Azimuth had 124 wins, 186 draws and ten losses for 67.81%. Guard had one win, 310 draws and nine losses. Every draw in this rematch was a timeout. The longer direct study used Linear, different starts and three settings, so the two studies do not isolate the effect of game length.

## Different opponents

In [480 games](first.json) on arena and clean settings, five candidates each faced eight mirror opponents, including themselves where applicable. The fitted Azimuth had 32 wins, 45 draws and 19 losses for 56.77%. Linear scored 52.08%, Guard 51.04%, Helios Five 48.96% and Helios Press 46.88%. The fitted model gained 9.90 percentage points against the common schedule relative to Press, with a 95% paired-start interval of 4.69 to 15.10.

Against 14 evolving Spread Shot pilots on [two ordinary camera settings](evolved.json), Press went 96/16/0 for 92.86%, Linear 97/8/7 for 90.18% and the fitted Azimuth 97/9/6 for 90.62% in win/draw/loss order. Linear's paired difference from Press was −2.68 percentage points, with a 95% paired-start interval from −5.36 to +0.45. Beating Press directly does not establish a stronger generalist.

## Transfer to a second simulator

The [sibling runner](away.js) paired each opponent, start and seat, with a 2,250-tick limit. Each game delivered one observation every two ticks with two ticks of input delay. Native and settled camera initialization produced identical records in all three arms on both schedules. The table reports one camera per start to avoid treating those repeats as independent evidence.

| Opponents | Games per pilot | Linear W/D/L | Fitted Azimuth W/D/L | Press W/D/L |
| --- | ---: | ---: | ---: | ---: |
| Eight mirror peers | 96 | 34/14/48 | 34/14/48 | 79/11/6 |
| 14 evolving mirrors | 224 | 179/7/38 | 179/7/38 | 159/29/36 |

The first gap in delivered ticks permanently disables [Azimuth's optional motion controller](../meridian/azimuth/motion.js). Both speed-seven variants then use the same pilot. They matched in result, timeout and game length on all 640 paired records including both initializations. Against the peers their score was 42.71% versus Press at 88.02%. Against the evolving mirrors they scored 81.47% versus 77.46%. These tests measure transfer between two private simulators. No live play was measured.

## Play and reproduce

Run `npm run arena` from `rikhil/`. Play the [speed-two build against Linear](http://127.0.0.1:8090/play/azimuthlinear/), [the same speed-seven build](http://127.0.0.1:8090/play/azimuthmirror/) or [the learned alternative](http://127.0.0.1:8090/play/azimuth/). The rooms use the unmodified frozen builds with full-rate controls.

```sh
node season7/azimuth/recipe.js report direct evolved first challenge
node season6/play.js 2007252000 HeliosPress arena 0 120 AzimuthLinear
node season7/azimuth/away.js report trial HeliosPress Linear Azimuth
node season7/azimuth/away.js report mirror HeliosPress Linear Azimuth
node --test --test-concurrency=1 test/azimuth-panel.test.js test/meridian-azimuth.test.js test/azimuth-away.test.js
```

To simulate the same schedules from a clean checkout, use `S4_MAX_WORKERS=1 node season7/azimuth/recipe.js run direct evolved first`.
For fresh sibling simulations, install the sibling environment referenced by [the adapter](../away.js), then replace `report` with `run` in the two sibling commands. The archived reports and their tests run without compiling that simulator.
