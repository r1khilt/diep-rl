# Can a timing change break a mirror stalemate?

Many Spread Shot games between strong pilots last until timeout. Downbeat tries one brief pause to offset the two players' repeating cycles. The simulator test confirms that the change is possible. The first seven attempts **all reduced Rapid 5's score**.

## Rule

The controller waits for a full-rate camera stream, two consecutive observations of its own center circle 16 ticks apart, a recognized rival fan and a visible opponent. At an aligned opportunity from tick 48 it holds the button up once, for 2 to 14 ticks. The underlying pilot still controls movement. A fresh copy takes over, warmed by past delivered frames beginning at the new phase. This realigns the pilot's internal timing with the new offset. It cannot read the rival build, layout, seed, seat, transport settings or future frames.

The [timing test](../../test/downbeat.test.js) follows only new center circles in the delivered camera. With a pause at 48 of length four, the initial releases at 2, 18 and 34 stayed in place. The next three appeared at 54, 70 and 86. All seven lengths preserved their offsets to the end of the short test. A missing frame before the pause disables the experiment for the duel.

## First screen

Every option played the [same 48 games](http://127.0.0.1:8765/studies.html?study=downbeatfirst), covering Haven 2, Gyre, Rapid 5 and a speed-two Haven 2 build. The layout modes were center, open and arena. Two fresh starts per cell with both seats yielded a total of 384 games and 370,308 ticks. Matches ended at 1,250 ticks with a draw counting half.

| Pause in ticks | Wins | Losses | Draws | Score |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 5 | 3 | 40 | 52.08% |
| 2 | 1 | 17 | 30 | 33.33% |
| 4 | 4 | 9 | 35 | 44.79% |
| 6 | 2 | 8 | 38 | 43.75% |
| 8 | 6 | 9 | 33 | 46.88% |
| 10 | 2 | 20 | 26 | 31.25% |
| 12 | 2 | 38 | 8 | 12.50% |
| 14 | 0 | 42 | 6 | 6.25% |

The eight-tick pause gained one win while adding six losses. These are exploratory results. The same experiment with Gyre uses a separate seed range. The control panel tests the pause alone, resetting the pilot alone and doing both. The late panel delays the decision until tick 576 and requires 395 pixels of separation.

## A different pilot

[Gyre](http://127.0.0.1:8765/studies.html?study=downbeatsecond) repeated the experiment with fresh starts, playing 384 games over 299,636 ticks. The original took 23.5 points in 48 games (11 wins, 12 losses and 25 draws). At pauses of 2, 4, 6, 8, 10, 12 and 14 ticks, the totals were 14.5, 22, 21.5, 19.5, 14, 3 and 1.5. The largest decreases occurred at the two longest pauses for both pilots.

## Separating the pause and the restart

The [controls](http://127.0.0.1:8765/studies.html?study=downbeatcontrol) compared the same Rapid 5 pilot on four new starts per cell with both seats. Each arm played 96 games. The original earned 45 points. All nine variations scored lower, including the three that changed only the controller's internal timing. The experiment covered 960 games and 903,602 ticks.

| Offset in ticks | Pause alone | Restart alone | Both |
| ---: | ---: | ---: | ---: |
| 2 | 38.5 | 34.5 | 36.5 |
| 8 | 22 | 30 | 43.5 |
| 14 | 30.5 | 5 | 2 |

At eight ticks the combined change produced five more wins than Rapid 5, eight extra losses and thirteen fewer draws. The paired difference was −1.56 points [−7.81, +4.69]. Missing releases can hurt even if the new offset is reasonable, and a restart can hurt on its own.

## Waiting for more separation

The [last panel](http://127.0.0.1:8765/studies.html?study=downbeatlate) waited until at least tick 576 and required a visible gap of 395 pixels before the change. Each arm played 120 games over the same four opponents and three conditions. The unmodified Rapid 5 earned 57 points. The 2-, 4-, 6- and 8-tick variants earned 35.5, 50.5, 43.5 and 31. The best intervention still lost 5.42 points in percentage terms [−10.42, −0.42]. We left Rapid 5 unchanged.

## Reproduce

After [setup](../../README.md#setup), inspect the saved result and run the tests from `rikhil/`. The last two commands replay the experiments in a clean results directory.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/downbeat/recipe.js report first second control late
node --test --test-concurrency=1 test/downbeat.test.js
node season7/downbeat/recipe.js run first second
node season7/downbeat/recipe.js run control late
```
