# CompassAim sibling-engine check

This is a separate evaluation of the frozen local pilot. No sibling data enters the fit. Run `node season7/compassaim/sibling.js` from rikhil with the sibling simulator available locally and CompassAim registered before Glint. The optional `smoke` argument checks builds, paired starts and action delivery on 240 short simulations. The harness uses the Phase adapter and its isolated initialization streams. It compiles the simulator in memory and retains only native outcomes, timing and hashes of starting positions.

The roster contains the original 15 classes plus Hunter, Gunner, Streamliner, Predator and Auto 5. For each class a fresh mutation of the first-wave Wild policy and a separate Pilot strategy share the same build. No policy was selected using outcomes. Each of the 40 policies plays eight layouts in both seats against Solstice, coast and CompassAim. The native simulator chooses the spawn, arena size and shape population. Both seats receive observations every two ticks and use the native two-tick delay. The limit is 2,250 ticks.

The settled diagnostic separately repeats the first two layouts per policy with the transient camera deletion flag cleared during slot initialization. Its layouts overlap with the native panel and do not count as independent evidence. The primary estimates use fixed-class weighting and resample paired layouts inside each opponent. These intervals describe sampling uncertainty for this roster only.

The compact records in sibling.json are ordered by the exported plan function. Each contains result, ticks, timeout and a start hash. The summary byFamily lists Wild first, then Pilot. No source code from the sibling engine is included.

## Matched results

[Full report](sibling.json) covers 2,400 simulations and 698,206 ticks on two workers. Native games accounted for 1,920 simulations on 320 paired starts. Each of the 480 settled repeats reproduced its corresponding native result, tick count, timeout status and start hash.

| Native policy | Wins | Losses | Draws | Points per game |
|---|---:|---:|---:|---:|
| Solstice | 612 | 17 | 11 | 96.48% |
| Coast | 618 | 12 | 10 | 97.34% |
| CompassAim | 614 | 16 | 10 | 96.72% |

CompassAim gained 0.23 percentage points over Solstice, with a 95% paired bootstrap interval of [0.00, 0.63]. It trailed coast by 0.63 points, interval [-1.41, 0.16]. The primary simulation advantage over both alternatives did not clearly transfer to the sibling panel. Ceiling effects were substantial, especially against the separate Pilot strategies where every player scored over 99%. The panel changes simulation, opponent policies and channel mix together, so it cannot identify which change drove the difference.
