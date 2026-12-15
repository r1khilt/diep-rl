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

## Eight different opponents

Gyre led the [follow-up](http://127.0.0.1:8765/studies.html?study=veerhold) with 52.97%. The four short searches failed to improve on Gyre on this roster too. Each pilot played four fresh starts per setting and opponent with both seats at the same 1,500-tick limit. The total was 2,560 games and 3,364,321 ticks.

| Pilot | Wins | Losses | Draws | Score | Difference from Gyre in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gyre | 82 | 63 | 175 | 52.97% | Reference |
| Variable | 51 | 66 | 203 | 47.66% | −5.31 [−9.06, −1.56] |
| Fixed | 63 | 58 | 199 | 50.78% | −2.19 [−6.25, +2.03] |
| Blind | 51 | 77 | 192 | 45.94% | −7.03 [−11.41, −2.50] |
| Instant | 68 | 65 | 187 | 50.47% | −2.50 [−6.41, +1.41] |
| Memory | 56 | 80 | 184 | 46.25% | −6.72 [−10.78, −2.97] |
| NoSpeed | 64 | 73 | 183 | 48.59% | −4.38 [−8.44, −0.47] |
| NoState | 59 | 86 | 175 | 45.78% | −7.19 [−11.56, −2.66] |

Blind and Instant trained separately. NoSpeed and NoState remove one signal from the already trained Memory model. Adding the speed signal back changed 92 outcomes and cost 2.34 points [−5.78, +0.94]. Adding the state back changed 144 outcomes and gained 0.47 points [−3.59, +4.53]. These uncertain effects do not explain the entire regression. The parent Gyre policy remains the stronger candidate for this setting.

## Reproduction

Run these checks from `rikhil/` after [setup](../../README.md#setup). The verifier reconstructs the optimizer state and proposal hashes after every update.

```sh
node season7/veer/recipe.js verify smoke 0 4
node season7/veer/recipe.js verify pilot 0 4
node season7/veer/panel.js report pilot pilothold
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

## Larger searches

All 16 training jobs finished, covering 207,360 games and 208,298,058 ticks. Each of the four architectures has four restarts. Every search ran 90 updates with 12 directions, three starts per direction, both signs and both seats. Each game was limited to 1,120 ticks. The portable histories retain all 1,440 updates. The [verifier](search.js) reconstructs the proposal and optimizer state after each one.

```sh
node season7/veer/recipe.js verify train 0 16
S4_MAX_WORKERS=1 node season7/veer/recipe.js run train 0 16
S4_MAX_WORKERS=1 node season7/veer/panel.js run train
S4_MAX_WORKERS=1 node season7/veer/panel.js run trainhold
```

Only the first command uses existing results. The remaining commands reproduce the searches and evaluations in a clean checkout. The highest score on the 11,520-game qualification panel selects one restart per family for the separate opponents.
