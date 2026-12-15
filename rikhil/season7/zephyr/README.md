# Zephyr · motion forecasts before and after the fan switch

Does the [Lodestar forecaster](../lodestar/README.md) add value to [Windrose](../windrose/README.md)? The frozen forecast network predicts how the rival will move. Zephyr conditions that prediction on the pilot's action. Marginal averages over possible actions. Both keep the normal PrismArc handoff. Single drops that handoff, and Swap changes the full-rate expert to Lodestar itself.

## Result

**Keep the existing handoff.** In the [mirror test](mirror.json), each controller played 1,080 games against nine Spread Shot pilots on 540 new paired starts. All four settings delivered frames at full rate. Results give half credit for draws.

| Controller | Wins | Losses | Draws | Score | Difference from Windrose, points | Changed outcomes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Windrose | 508 | 257 | 315 | 61.62% | — | — |
| Zephyr | 508 | 255 | 317 | 61.71% | +0.09 [−0.79, +0.93] | 32 |
| Marginal | 513 | 249 | 318 | 62.22% | +0.60 [−0.09, +1.34] | 28 |
| Single | 478 | 285 | 317 | 58.94% | −2.69 [−5.56, +0.14] | 499 |
| Swap | 483 | 261 | 336 | 60.28% | −1.34 [−4.03, +1.25] | 463 |

The 95% intervals resample starts within each opponent and setting, keeping the two seats paired. Changing the handoff matters much more than changing the forecast before it. Neither forecast established an advantage over Windrose.

The [48-class test](field.json) gave Zephyr one more win in 3,456 games. The [modified opponents](variants.json) included three changed policies for each of 16 other classes, 3,072 games per candidate. Neither forecast changed an outcome or end tick there. The [delivery comparison](timing.json) between Zephyr and Windrose had no changed outcome or end tick in 1,536 games per candidate. Matching results alone do not establish that every control input was identical. We count 28,096 games including the 40-game smoke test. No network was refit.

## Reproduce

From `rikhil/` with [the simulator installed](../../README.md#setup) run

```sh
node season7/zephyr/report.js
node --test test/zephyr.test.js
```

To rerun the 5,400-game mirror comparison use `S4_MAX_WORKERS=1 node season7/zephyr/recipe.js run mirror` from a clean output directory. The other keys are `smoke`, `field`, `variants` and `timing`. Each run replaces the corresponding local research archive after verification.
