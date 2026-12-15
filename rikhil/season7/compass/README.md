# Compass on Windrose

[CompassAim](../compassaim/README.md) chooses a forecast once, when the original Glint, its coasting alternative and the underlying pilot first disagree about aim. This study transfers two previously trained selectors to the full Windrose controller and keeps its outer responses in place. It measures the deployed controller with a complete duel for each policy.

| Test | Candidate | Baseline | Games each | Candidate score | Baseline score | Change in percentage points with 95% interval |
|---|---|---|---:|---:|---:|---:|
| 48 classes, eight settings | Compass | Windrose | 6,144 | 93.53% | 92.99% | +0.55 [0.31, 0.79] |
| Same starts | Frame | Windrose | 6,144 | 90.67% | 92.99% | −2.32 [−2.65, −1.99] |
| 15 classes, three mutations each | Compass | Windrose | 4,320 | 96.52% | 96.04% | +0.47 [0.01, 0.94] |
| Same starts | Earlier | Windrose | 4,320 | 96.56% | 96.04% | +0.52 [0.12, 0.91] |
| Same starts | Coasting | Windrose | 4,320 | 95.30% | 96.04% | −0.74 [−1.32, −0.17] |
| Same starts | Frame | Windrose | 4,320 | 90.02% | 96.04% | −6.02 [−6.57, −5.44] |
| Four new mutations each with [Align](../gust/README.md) | Combined | Align | 5,400 | 96.95% | 96.69% | +0.26 [−0.14, 0.67] |
| Same starts | Single | Align | 5,400 | 96.45% | 96.69% | −0.24 [−0.54, 0.06] |

Compass uses the replication weights. Earlier uses the pilot weights. Coasting forces one option. Frame and Single use Sonar frame-level decisions. Combined adds Compass to Align. Their interaction is uncertain, so the new evidence for Compass alone does not establish the best combination. All intervals resample starts within fixed opponent and environment cells, keeping seats paired. Each draw at 1,500 ticks is worth half a win. These are unadjusted comparisons in the simulator.

## Replay

The [comparison viewer](http://127.0.0.1:8765/studies.html) can filter any of these records by opponent or delivery setting. The archived JSON stores terminal health, timeouts, duration and outcome for every policy and start. Run from `rikhil/` after [setup](../../README.md#setup).

```sh
node season7/compassaim/bench.js show
node --test --test-concurrency=1 test/compassaim.test.js test/compass-field.test.js
node season7/studies.js
```

To reproduce the entire simulation in a clean copy, run `S4_MAX_WORKERS=2 node season7/compassaim/bench.js run smoke preflight field transfer interaction`. Raw outputs are written to `runs/s7/` and verified before replacing the portable result files. The optional Guarded arm keeps Glint on continuous or regular two-tick feeds. It infers delivery pattern only from observed frame times.

## Fourteen settings

On a [new 48-class panel](http://127.0.0.1:8765/studies.html?study=compassbreadth) with 13,440 games each, Compass scored 93.59%, Earlier 93.44%, Guarded 93.47% and Windrose 93.19%. The gain for Compass was +0.41 percentage points [0.22, 0.60]. This four-arm test used 53,760 simulated games including both seats. Reproduce with `S4_MAX_WORKERS=2 node season7/compassaim/bench.js run breadth`.

The [next comparison](http://127.0.0.1:8765/studies.html?study=compassshift) used 75 changed pilots, five per class, with all 14 settings. Each controller played 14,700 games. Compass had 13,871 wins, 327 losses and 502 draws, scoring 96.07%. Windrose scored 95.21%, Earlier 95.99% and Guarded 96.00%. The gain for Compass over Windrose was +0.86 points [0.61, 1.11]. This is a test of the forecast component alone. Run `S4_MAX_WORKERS=2 node season7/compassaim/bench.js run shift` to reproduce it.
