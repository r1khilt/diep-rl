# Shoal · testing the Factory response

Vortex keeps an existing Factory specialist on two-tick feeds. Shoal allows it to run at full rate. **Keep the gate.** The largest apparent gain on School disappeared against more pilots.

| Full-rate trial | Games per player | Vortex | Lead | Paired gain in points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| [School](http://127.0.0.1:8765/studies.html?study=shoalalone) | 80 | 37.50% | 50.00% | +12.50 [−1.25, +26.25] |
| [School, Kitehawk and Osprey](http://127.0.0.1:8765/studies.html?study=shoalcompare) | 180 | 45.56% | 40.56% | −5.00 [−11.67, +1.67] |
| [Six other Factory pilots](http://127.0.0.1:8765/studies.html?study=shoalsecond) | 360 | 75.28% | 68.33% | −6.94 [−11.39, −2.78] |

The first trial screened six changes against Vortex. Open only lifts the restriction. Lead also changes the timing of the aim prediction. Direct reduces attention to the smaller units. Guard increases it. Still leaves movement to the underlying pilot and Early shortens the intervention. All seven use the same legal build. The [control](http://127.0.0.1:8765/studies.html?study=shoalhalf) gives both sides a two-tick feed. Open and Vortex have identical results, remaining health and durations in each of its 144 games per player.

The 5,348 archived games use the pinned simulator. Intervals resample paired starts with opponents and settings fixed. Draws earn half credit. The trials measure individual rosters, with no correction for screening several variants.

## Reproduce

From `rikhil/`, run the report and tests on the published results. To play every game again, use a fresh checkout with the simulator installed.

```sh
node season7/shoal/probe.js report alone compare second half
node --test --test-concurrency=1 test/shoal.test.js
S4_WORKERS=1 S4_MAX_WORKERS=1 node season7/shoal/probe.js run alone compare second half
```
