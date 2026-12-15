# Lookout against Streamliner

On a camera that updates every two ticks, Squall sometimes loses the wider-view Streamliner beyond the edge of the screen. Lookout estimates the direction of the source from the outermost visible shots in a dense stream. Three consistent observations can trigger pursuit. The newest visible body position gradually gives way to this estimate when the opponent leaves view. A central Spread Shot projectile cancels the response. A change in frame stride disables the specialist for the rest of that game.

**Snap** is a fixed variation with a shorter target distance, a straighter approach and less lead. The seven-start pilot selected Snap among eleven options including Squall. Treat the pilot as selection data. Two more studies used fresh starts. All scores award half a point per draw.

| Test | Player | Wins | Losses | Draws | Score |
|---|---|---:|---:|---:|---:|
| Native vs Flank and Wild | Squall | 159 | 223 | 2 | 41.67% |
| Native vs Flank and Wild | Lookout | 221 | 163 | 0 | 57.55% |
| Native vs Flank and Wild | Snap | 248 | 135 | 1 | 64.71% |
| Other classes and pilots | Squall | 368 | 60 | 20 | 84.38% |
| Other classes and pilots | Snap | 368 | 60 | 20 | 84.38% |

On the second simulator, Snap gained **23.05 percentage points** over Squall. The paired 95% bootstrap interval was +17.45 to +28.91 points, grouping both opponents and both seats by start. These 96 starts used the same two adversaries as the pilot. The seven-control test used native and sampled primary conditions with 16 starts per condition. Outcomes agreed on all 448 games per policy. Duration changed on 22 games, so the gate can affect play against other controllers. See [recorded results](results.json).

## Timing on the primary simulator

On 24 shared starts, both seats, two layouts and six Streamliner pilots,
Snap held a large advantage whenever the camera updated every other tick.
The four extra Streamliners use related Wild controllers with changed
movement and builds. Improvement held across those four taken together.
They probe a family of strategies, so this test has limited scope.

| Camera | Input delay | Squall | Snap | Difference in points and 95% interval |
|---|---:|---:|---:|---:|
| Every other tick | 0 | 13.11% | 76.65% | +63.54 [57.12, 69.62] |
| Every other tick | 2 ticks | 53.91% | 77.86% | +23.96 [18.06, 30.03] |
| Every other tick | 4 ticks | 15.02% | 78.04% | +63.02 [57.20, 68.49] |
| Every tick | 0 | 65.89% | 65.89% | 0.00 [0.00, 0.00] |

Each row holds 576 games per player. [All 4,608 results](timing.json)
include paired intervals that keep all observations sharing a start together.
The clean runs also matched on duration and terminal health.

## Reproduce

Use Node 26.5.0 from `rikhil/`. The native runs require the adjacent simulator. Its code and weights are kept local. The separate timing comparison runs on the primary engine with two layouts, six Streamliner players and the same starts in both seats.

```sh
node season7/lookout/panel.js lookout-pilot 1150100000 7 native
node season7/lookout/panel.js lookout-native 1150200000 96 native Squall,Snap,Lookout
node season7/lookout/panel.js lookout-control 1150300000 16 native,sampled Squall,Snap controls
node season7/lookout/report.js
node season7/lookout/links.js
node season7/transfer/stress-run.js transfer7-lookout runs/s7/transfer7-lookout-in.json
node season7/lookout/transfer.js
node --test test/lookout.test.js
```

[Beacon](../beacon/README.md) combines Snap with a separate response for Spread Shot mirrors.
