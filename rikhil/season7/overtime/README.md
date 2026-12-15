# Why Press loses long duels to Azimuth Linear

The [earlier direct matchup](../azimuth/README.md) ended in 86 wins, six draws and four losses for the faster build. Helios Press stops applying its optional mirror correction after 1,500 ticks. Of the 44 decisive games that continued past that point, all 44 ended in wins for Linear. We tested the cutoff and the two players' regeneration separately.

## Keeping the correction on

Only the duration of the Press correction changed. The explicit control wraps Helios Passive with the original 1,500-tick correction. The candidate extends it to 3,000 ticks. The original, control and candidate produced identical terminal records on the [short control](control.json). In a full replay of the one changed long game, the control matched Press on every frame. The candidate first differed after the original cutoff.

The [main comparison](first.json) used 16 new layouts on each of five settings with both seats played, including slight changes to the physics. The opponent was always Azimuth Linear. Of 160 games per candidate, 84 lasted longer than 1,500 ticks.

| Policy | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Press | 12 | 7 | 141 | 9.69% |
| Extended correction | 12 | 6 | 142 | 9.38% |

159 terminal records matched exactly, including time and remaining health. The extension changed one draw to a loss. This test gives no reason to replace the original cutoff. All historical pilots keep their original behavior.

## Reallocating build points

The [health experiment](regen.json) changed only the last three stats of Press and retained its original control logic. Each pilot played the same 32 games against Linear. Scores give half credit for a draw. The change interval resamples starts within each of the four settings, keeping both seats together.

| Body / maximum health / regeneration | Wins | Draws | Losses | Score | Change in points with 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| 6 / 4 / 0 | 1 | 0 | 31 | 3.13% | Reference |
| 5 / 4 / 1 | 2 | 4 | 26 | 12.50% | +9.38 [3.13, 17.19] |
| 5 / 3 / 2 | 4 | 17 | 11 | 39.06% | +35.94 [25.00, 45.31] |
| 4 / 2 / 4 | 4 | 20 | 8 | 43.75% | +40.63 [31.25, 50.00] |
| 3 / 1 / 6 | 7 | 13 | 12 | 42.19% | +39.06 [25.00, 53.13] |

All 20 draws with four regeneration points were timeouts. Six points produced more wins and more losses. Removing regeneration from Linear in the [reverse experiment](reverse.json) reduced its wins from 31 to 27 in 32 games against Press. It still scored 89.06%. Every stat distribution was fixed before spawning. These are small private-simulator studies. This allocation trades off three stats, so it cannot identify the effect of a single stat in isolation.

## Fresh starts against Azimuth Linear

The [larger test](confirm.json) gave each build 12 starts per setting in both seats with a 3,000-tick limit. It added a fifth setting with altered physics. These are independent starts against one known opponent. The estimates below compare each build with Press on the same layouts and seats.

| Regeneration | Wins | Draws | Losses | Score | Change in points with 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 1 | 7 | 112 | 3.75% | Reference |
| 2 | 13 | 49 | 58 | 31.25% | +27.50 [21.25, 33.75] |
| 4 | 21 | 50 | 49 | 38.33% | +34.58 [27.50, 41.67] |
| 6 | 20 | 49 | 51 | 37.08% | +33.33 [26.67, 40.00] |

The improvement held up, though even the best of these allocations still lost more than twice as often as it won. Four and six points finished just 1.25 points apart. On the 75 games where Press survived past the one-minute mark, Press drew seven and lost 68. Four won 13, drew 34 and lost 28 on those same starts.

## Reproduce

From `rikhil/` use the following commands. To repeat the simulations in a clean checkout, replace `report` with `run` and set `S4_MAX_WORKERS=1`.

```sh
node season7/overtime/recipe.js report control first regen reverse confirm
node --test --test-concurrency=1 test/overtime.test.js
node season6/play.js 2029695100 AzimuthLinear arena 0 120 OvertimeFour
npm run arena
```

Play [Overtime Four](http://127.0.0.1:8090/play/overtimefour/) or [Overtime Six](http://127.0.0.1:8090/play/overtimesix/) with Linear's speed-seven build. The bot and player both receive every frame.
