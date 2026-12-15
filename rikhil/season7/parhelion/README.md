# Parhelion

Parhelion keeps the speed-seven build and the full-rate behavior of [Azimuth Linear](../azimuth/README.md). Azimuth disables its optional movement correction after any skipped tick. Parhelion adds a separate controller for those games. It needs evidence of a Spread Shot pattern in the delivered camera before changing a command.

The movement controller estimates lateral motion in units per tick, uses the elapsed time between observations, and checks nearby hazards and map edges. It defers to the original pilot after a hit or at low health. The aim controller estimates when a command will take effect by matching observed releases to recent commands. Regular alternate frames give a pair of possible release times. Irregular arrivals use a distribution over delays. Neither controller receives the opponent identity, camera configuration or simulator state.

## First comparisons

The [home comparison](first.json) uses eight mirror rivals and three starts per rival on each of two layouts. Both players see alternate frames and have two ticks of input delay. Each start is played from both seats, with a 1,500-tick limit. Draws earn half a point.

| Controller | Home wins / draws / losses | Score | Second simulator wins / draws / losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Azimuth Linear | 25 / 21 / 50 | 36.98% | 6 / 14 / 12 | 40.63% |
| Aim alone | 47 / 22 / 27 | 60.42% | 9 / 13 / 10 | 48.44% |
| Movement alone | 41 / 18 / 37 | 52.08% | 10 / 13 / 9 | 51.56% |
| Parhelion | 61 / 13 / 22 | 70.31% | 14 / 10 / 8 | 59.38% |
| Helios Press | 72 / 18 / 6 | 84.38% | 21 / 11 / 0 | 82.81% |

Home improvement over Linear was 33.33 percentage points, with a 95% paired-start interval of 26.04 to 40.63. Resampling the eight rival identities gives a wider interval of 4.17 to 57.29. Helios Press still leads on this schedule.

The [second simulator](away.js) uses two new starts per rival, both seats and a separate spawn algorithm. The table gives the native initialization only. The settled initialization replayed those starts and gave identical counts. Both experiments are private simulations.

The [cost trace](cost.json) came from Linear across four settings. Over 9,825 shared delivered frames and five timed passes, median process CPU time per frame was 185.43 µs for Linear, 214.46 µs for Parhelion and 256.62 µs for Press. The measurements include a mix of active and inactive corrections. They exclude simulation and model construction.

## Longer second-simulator test

Ten additional starts per rival, both seats and a 2,250-tick limit yielded 160 games per pilot for each camera initialization. The initializations reuse the same layouts. Here are the native results.

| Controller | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| [Linear](extended-linear.json) | 43 | 15 | 102 | 31.56% |
| [Aim alone](extended-aim.json) | 75 | 35 | 50 | 57.81% |
| [Movement alone](extended-move.json) | 79 | 27 | 54 | 57.81% |
| [Parhelion](extended-both.json) | 109 | 8 | 43 | 70.63% |
| [Press](extended-press.json) | 124 | 24 | 12 | 85.00% |

Parhelion gained 39.06 percentage points over Linear with a 95% paired-start interval of 30.63 to 47.19. The alternate initialization gave the same totals. The speed-seven pilot still lost 43 games to Press's 12 against these common opponents.

Two separate exploratory screens used 64 games per arm in the primary simulator. In the [aim screen](aim.json), shifting both estimated release slots one tick earlier improved the score from 66.41% to 73.44%. Shifting them one tick later scored 3.13%, as did using the full timing distribution. In the [movement screen](move.json), the more aggressive Fast preset raised wins from 40 to 45 and losses from 12 to 16. These screens do not establish that either change will carry over to other timing conditions.

## Run

Use these commands from `rikhil/`. The archived reports can be read without the second simulator. Fresh sibling games require the checkout described in [the adapter](../away.js).

```sh
node season7/parhelion/recipe.js report first aim move
node season7/parhelion/away.js report test Linear Both Press Move Aim
node season7/parhelion/away.js report extended Linear Both Press Move Aim
node season6/play.js 2029350500 HeliosPress near 0 60 Parhelion
node --test --test-concurrency=1 test/parhelion.test.js
```

On a clean checkout, use `S4_MAX_WORKERS=1 node season7/parhelion/recipe.js run first` and replace `report` with `run` in the sibling command. Run `node season7/parhelion/recipe.js cost` to measure the same frame schedule on your hardware.

Run `npm run arena` for [Parhelion](http://127.0.0.1:8090/play/parhelion/) or [Parhelion Mirror](http://127.0.0.1:8090/play/parhelionmirror/). In the human rooms only the bot receives the added delay or frame loss.
