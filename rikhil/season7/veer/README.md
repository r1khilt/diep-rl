# Learning a correction for Spread Shot mirrors

[Gyre](../gyre/README.md) already adjusts its movement to the pressure on each player. Veer learns a second correction on top of that policy and keeps every original weight fixed. Only the full-rate mirror response can change. A different class or delivery pattern can still fool the recognition code, so the comparisons include separate checks on those decisions.

## Four matched searches

Each search starts by following Gyre exactly. **Fixed** learns four offsets to the preferred distance, avoidance, lateral movement and trust in the underlying pilot. **Blind** adds four recurrent cells while keeping the opposing speed input at zero. **Instant** includes the speed estimate but removes temporal state. **Memory** uses both. The speed estimate comes from [Knot](../knot/README.md) after a visible fan and at least three consistent observations. Other inputs include current range, closing and lateral velocities, pressure, position, health and recent damage. The cells have independent learned decay times. They update in units of elapsed observed ticks.

The [evolution strategy](search.js) perturbs the parameters in opposite directions. Both directions play the same layouts, opponents and seats. Each training return is the result in −1, 0 or 1 plus 0.32 times the clipped final health difference divided by 178. The optimizer ranks absolute paired differences, retains their signs and uses the resulting weighted directions in an Adam update. A tie gives a zero update from that direction. The model uses a moving mean of the parameters. Only wins, losses and half-credit draws count in evaluation.

The four short searches each played 288 games. They used nine updates, four directions, two starts per direction, both signs and both seats. Training stopped at 720 ticks. The [qualification](http://127.0.0.1:8765/studies.html?study=veerpilot) used the same eight opponents, 80 new starts, both seats and a 1,500-tick limit.

| Pilot | Wins | Losses | Draws | Score | Difference from Gyre in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Variable | 31 | 47 | 82 | 45.00% | −7.50 [−12.81, −2.19] |
| Gyre | 39 | 31 | 90 | 52.50% | Reference |
| Fixed | 38 | 36 | 86 | 50.63% | −1.88 [−7.19, +3.44] |
| Blind | 39 | 47 | 74 | 47.50% | −5.00 [−10.00, 0.00] |
| Instant | 41 | 36 | 83 | 51.56% | −0.94 [−6.25, +4.38] |
| Memory | 27 | 50 | 83 | 42.81% | −9.69 [−14.38, −5.00] |

No correction improved on Gyre here. Each interval resamples the two seats of a layout together within each opponent and setting 4,000 times. With just two starts per cell, treat these as preliminary. The [separate opponent panel](panel.js) also evaluates the same Memory weights with either the speed input or temporal state removed.

The [timing test](pilot-cost.json) used the same 12,000 delivered frames across 20 clips for all controllers, with one warmup and six measured passes. Median CPU times per frame were 122.3 μs for Variable, 127.8 for Gyre, 127.0 for Fixed, 128.1 for Blind, 132.2 for Instant and 132.6 for Memory. The wall time at the 95th percentile for Memory was 249.3 μs. Timings depend on the host and other work.

## Reproduction

Run these checks from `rikhil/` after [setup](../../README.md#setup). The verifier reconstructs the optimizer state and proposal hashes after every update.

```sh
node season7/veer/recipe.js verify smoke 0 4
node season7/veer/recipe.js verify pilot 0 4
node season7/veer/panel.js report pilot
node --test --test-concurrency=1 test/veer.test.js
```

In a clean results directory, these commands retrain the four policies and score them. The two evaluation stages use different rivals and starts.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/veer/recipe.js run smoke 0 4
node season7/veer/recipe.js run pilot 0 4
node season7/veer/panel.js run pilot
node season7/veer/panel.js run pilothold
node season7/veer/cost.js pilot
```

The larger training schedule uses 90 updates, 12 directions, three starts, both signs and both seats per run. Four independent restarts of each model give 16 jobs and 207,360 planned games. Use `node season7/veer/recipe.js show train 0 16` to inspect it without starting any training. For each family, the highest score on a new qualification panel chooses the one restart to evaluate on separate opponents.
