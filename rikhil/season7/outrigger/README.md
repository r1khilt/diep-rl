# Outrigger

This isolated experiment changes Vortex's Gyreregular expert. PrismArc chooses the same specialist from the same camera history. The two-tick and irregular-feed experts, the build and all trained weights stay fixed.

* **Vortex** runs the published controller unchanged.
* **None** sets the movement credit for projected interceptions to zero. It still scores defensive contacts when choosing aim.
* **Recomputed** defers the Gyre movement choice. It gives credit for projected contacts of the selected wing after Intercept and Orbitals finish, using the calibrated release group. It gives no credit without an active Orbitals release.
* **Both** adds the opposite wing to Orbitals' candidate score and to the movement credit. Each wing has a separate energy budget. They share the predicted remaining mass of each incoming object. Center releases still fire once.

All variations retain the original Orbitals angle candidates, its trained forecast and its stock travel curve. In particular, this does not correct the speed difference between the inner expert and the equipped build. The new decisions are sequential. They do not exhaustively search a Cartesian product of aim and movement. The predicted contacts are model estimates, not verified collisions.

## Reproduce

From the rikhil directory, use a single worker. Run in a fresh copy without generated results to repeat the simulation. A run resumes saved complete four-arm matches after checking the roster, schedule and record format.

```sh
node season7/outrigger/run.js cost
node season7/outrigger/run.js run regular transfer timing
node season7/outrigger/run.js report regular transfer timing
node --test test/outrigger.test.js
```

The regular panel uses three fresh starts per opponent and condition, both seats, and a 1,500-tick limit. Vortex, Haven2, Rapid5 and Orrery each appear in center, open, arena, physics and clean. The clean condition uses the larger arena with shapes. Transfer checks School and Orbit at full rate. Timing checks Haven2 and Rapid5 on sampled and burst feeds. These last two panels are small routing checks.

Each record gives result, ticks and both final health values in candidate-first order. Extra fields count regular expert selections, active Orbitals decisions, changes from Breakwater aim when movement was available, decisions with a positive projected payment and later aim overrides. Counters include PrismArc prefix replay. The report compares both seats together, stratifies by condition and draws 4,000 paired bootstrap replicates. Grids use win, draw, loss order with Vortex as rows. Intervals are exploratory and unadjusted for multiple comparisons.

The timing replay uses identical off-policy cameras, rotates arm order and discards a warm-up round. Its differences count movement and aim changes respectively. It also checks every None action against the ordinary factory with only the regular expert's coupling coefficient set to zero.

## Results

Keep Vortex. On 60 fresh full-rate starts, Both finished one match point ahead. The interval includes losses and gains of several percentage points.

| Arm | Wins / losses / draws | Score | Difference vs Vortex, percentage points (95% interval) | Median CPU µs/frame |
| --- | --- | --- | --- | --- |
| Vortex | 13 / 4 / 103 | 53.75% | Reference | 120.2 |
| None | 12 / 10 / 98 | 50.83% | −2.92 (−7.50 to +1.25) | 118.1 |
| Recomputed | 14 / 5 / 101 | 53.75% | 0.00 (−3.75 to +3.75) | 119.6 |
| Both | 16 / 5 / 99 | 54.58% | +0.83 (−3.33 to +5.00) | 122.2 |

Both converted ten Vortex draws to wins and three to losses. It lost one previous win and drew seven. One previous loss became a win and two became draws. The small advantage came from Haven2 and Vortex (+1.67 points each), with ties on Rapid5 and Orrery. Center starts contributed +12.50 points, clean +2.08, physics −2.08 and open and arena −4.17 each. Those slices contain just 24 games per arm. The total was tied in seat zero and +1.67 points in seat one.

The injected None controller matched the stock uncoupled controller on all 4,800 replay frames. Relative to Vortex, None changed three movement choices and Recomputed changed ten. Both changed ten movement choices and 22 aims. Across the 120 full-rate Both games, later wrappers never overrode the regular expert's aim. Its 30,331 decisions with projected credit include prefix replay. No collision ground truth was collected. In 64 additional transfer and timing games the regular route stayed inactive. All variants matched Vortex on outcome, duration and both health values.

The 544 scored games exclude the eight off-policy timing streams. A separate repeat schedule is defined but has not been run.
