# Restoring a learned response on the two-tick feed

[HaloAim](../haloaim/README.md) learned a camera-based pursuit correction on an earlier build. Its original experiment favored turning the correction off when the camera updated exactly every other tick. Vortex inherited that rule. We tested it again after the build, movement and supporting policies had changed.

**Halo** lets the existing two-track detector activate on every feed. **Plover** keeps the original guard on the two-tick feed until it also sees a circle of radius 17. This size usually distinguishes Predator from Hunter. The actual decision also requires the original paired tracks. Both variants retain Vortex’s learned weights, build, perception and other specialists. They receive the camera and public map size. They never get the opponent’s class or the delivery settings.

## What changed

The [six-way screen](http://127.0.0.1:8765/studies.html?study=ploverscout) tested the targeting and movement alternatives from Auk alongside Halo. The other four alternatives changed the score by −2.08, +0.52, +1.56 and −11.98 points. Halo gained 5.73 points. In a [screen in the second simulator](http://127.0.0.1:8765/studies.html?study=plovernativeprobenative), Halo gained 19.38 points. The screens informed our choice of challenger. The table uses new starts.

| Simulator and opponents | Games per pilot | Vortex | Halo | Paired change in points [95% interval] |
| --- | ---: | ---: | ---: | ---: |
| [First, 16 variants](http://127.0.0.1:8765/studies.html?study=ploverconfirm) | 1,280 | 93.20% | 95.47% | +2.27 [0.78, 3.75] |
| [First, two fixed opponents](http://127.0.0.1:8765/studies.html?study=ploverfixed) | 576 | 82.81% | 88.37% | +5.56 [2.60, 8.68] |
| [Second, 16 variants](http://127.0.0.1:8765/studies.html?study=ploverrepeatnative) | 768 | 79.69% | 86.91% | +7.23 [4.10, 10.16] |

The second simulator used its own camera, physics and 2,250-tick limit. The first used four two-tick conditions and a 1,500-tick limit. Scores credit draws at half. Each opponent contributes equally. The paired bootstrap resamples starts within each setting and opponent with both seats together. The intervals condition on this roster and omit method selection. The settled-camera diagnostic reuses the native layouts and does not supply independent evidence.

## Does the third size help?

| Additional trial | Vortex | Halo | Plover | Plover change from Vortex in points [95% interval] |
| --- | ---: | ---: | ---: | ---: |
| [First, 1,024 games each](http://127.0.0.1:8765/studies.html?study=ploverrefine) | 90.43% | 92.63% | 94.04% | +3.61 [2.44, 4.79] |
| [Second, 576 games each](http://127.0.0.1:8765/studies.html?study=ploverrefinenative) | 77.60% | 87.33% | 85.76% | +8.16 [5.73, 10.76] |

Plover left all 512 Hunter games in the first trial unchanged down to the final health values. The extra rule helped against those Hunter variants by preserving the baseline. It gave up nine Halo wins against Hunter in the second trial. Both pilots improved the Predator score in both simulators.

Against the other 46 classes, neither [Halo](http://127.0.0.1:8765/studies.html?study=ploverguard) nor [Plover](http://127.0.0.1:8765/studies.html?study=ploversafety) changed a finish, duration or health value across 1,104 paired games each. Halo also left the [640 games with other camera settings](http://127.0.0.1:8765/studies.html?study=ploversimple) unchanged. These are development results for two specific matchups. They do not establish a general 1v1 win rate.

## Reproduce

From `rikhil/`, with the [simulator dependencies](../../README.md#setup) and the sibling checkout for the second engine, use these commands to read or test the committed records.

```sh
node season7/plover/recipe.js report scout confirm fixed refine guard simple safety
node season7/plover/away.js report nativeprobe Vortex Halo Momentum Route Aim Step
node season7/plover/away.js report repeat Vortex Halo
node season7/plover/away.js report refine Vortex Halo Plover
node --test --test-concurrency=1 test/plover.test.js test/haloaim.test.js
```

To regenerate all 22,080 games in a clean results directory, set `S4_WORKERS=1` and `S4_MAX_WORKERS=1` and replace `report` with `run` in the first four commands. Each result file binds the exact pilot parameters and schedule to a SHA-256 digest. The cross-simulator loader checks the per-start hashes across players before pairing their results.
