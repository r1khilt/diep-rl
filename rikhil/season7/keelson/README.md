# Keelson · one late decision in a full-rate Spread Shot mirror

**Keep Vortex.** In 384 fresh paired comparisons both policies scored 52.21%. Keelson added 13 wins and 13 losses. Its loss rate increased by 3.39 percentage points [1.04, 5.73], exceeding the study threshold on the point estimate. The score difference interval was [−2.21, +2.21] points.

| Confirmation panel | Vortex W/D/L | Keelson W/D/L | Score change, points | Loss change, points |
|---|---:|---:|---:|---:|
| Primary opponents on fresh starts | 14/107/7 | 18/100/10 | +0.39 | +2.34 |
| Primary opponents on unseen layouts | 7/117/4 | 15/106/7 | +1.95 | +2.34 |
| Fresh policies on unseen layouts | 18/99/11 | 19/91/18 | −2.34 | +5.47 |
| Combined | 39/323/22 | 52/297/35 | 0.00 | +3.39 |

Keelson converted 19 draws to wins and ten draws to losses. It also reversed seven wins into losses and three losses into wins. The learned policy chose compression 102 times and shelter four times. Actual commands differed in 104 games. New opponents exposed the cost of taking these risks.

The 31,789-byte model was fitted after 384 training simulations. Training Vortex recorded 10/111/7, always selecting compression recorded 27/86/15, and shelter recorded 13/105/10. Cross-validation selected a 0.04 margin and 0.05 estimated excess loss ceiling with 16/103/9. The 986 actual study simulations took 1,390,651 ticks including the probe, screen, training and confirmation. [Timing](cost.json) on seven rounds of 11,338 identical delivered frames gave median CPU time of 119.90 µs/frame for Vortex and 117.63 for Keelson. The wrapper still runs Vortex every frame. The small timing reversal may reflect measurement noise.

## Design

This offline experiment wraps the released Vortex without changing its build or aim. In a 48-duel probe the original player drew 42, won five and lost one. Mirror opponents repeatedly separated by 650–750 camera pixels. A new movement command could sacrifice protection during a chase. The experiment asks when closing in is worth it.

Only delivered frames, the public arena side and the pilot's current action reach the controller. A gap between delivered ticks turns off the correction. The existing PrismArc fan detector must see a central disk and two different fan widths. Starting 535 ticks after the first living frame, the V-trace observer tracks relative body motion. From tick 560, take one decision on a tracked firing frame, or keep the original if none arrives. There is no remaining-time signal. The decision uses own health, decayed damage, a clean streak, separation, room to retreat behind each body along the sightline, relative radial and enemy lateral speeds, incoming and outgoing clusters, and the balance of central cover. All 12 values come from delivered observations. Neither opponent health nor terminal simulator state enters the predictor.

The screen compares three branches to holding. Compression nudges the pilot toward a 370-pixel gap. Pin follows enemy motion most strongly near walls. Lunge alternates 88-tick attacks with the original movement. Compression won five of 16 originally drawn games and lost two. Pin won one and lost two. Lunge won two and lost five. We retained compression and introduced shelter, a gentler intermittent 425-pixel approach that requires fewer nearby incoming disks and at least 48% health. Both return movement to the pilot during sharp health drops. The decision stays fixed while these safeguards continue to update.

## Learning

Training compares hold, compression and shelter from each of 128 matched starts including both seats. The evaluator reruns the entire deterministic duel for each alternative and checks the decision time and feature vector. Each arm's label is the difference from holding in terminal score, less 0.36 times the change in loss indicator. Wins earn one, draws half a point. A separate label records the change in losses alone.

The predictor averages 64 shallow regression trees. Each bootstrap draws whole two-seat starts. At each node, 13 random feature thresholds compete on squared-error reduction for both alternative utilities. Leaves require at least 11 observations and shrink each effect toward zero by seven pseudo-observations. During four-fold cross-validation with paired seats, nine combinations of utility margin and loss ceiling compete by mean penalized score with a further penalty above two extra losses. The top unbounded setting incurred four extra losses in development. Before any confirmation, selection was restricted to settings with at most two extra cross-validation losses out of 128. The resulting cutoffs govern one final fit on the full training panel. A predicted risk ceiling applies to a sample estimate and cannot guarantee a maximum true loss rate.

## Confirmation plan

Use the frozen model for all three panels below. Each has eight independent random starts per opponent and condition with both seats. The primary opponents are Vortex, Rapid 5, Armor and Haven 2. [bench.js](bench.js) reconstructs Armor from the regular Gyre expert, Sundial's camera guard and the slower stat allocation. Four new opponents alter movement, equipment and aim lead. The unseen layouts use the arena layout and the larger Danny-style spread with shapes. All episodes use a 1,500-tick cap.

The primary comparison pools the three equally weighted panels. A score gain requires a paired 95% interval above zero. For this study, a material loss increase means over two percentage points, so a claim of controlled risk requires the upper endpoint of the loss-rate difference to stay at or below that threshold. Intervals resample whole two-seat starts within opponent and condition over 4,000 replicates. They describe these fixed opponents and settings. Panels, individual opponents and seats are descriptive.

In confirmation the control stores the decision vector. If the frozen policy would hold, its action sequence is identical throughout the game, so the evaluator copies that result and records the reuse. Otherwise, a separate simulation runs the learned branch and checks agreement at the decision. The [ledger](ledger.json) counts actual training and evaluation simulations and excludes timing and test replays. Result grids use control rows and candidate columns in win/draw/loss order. Every stored row includes the schedule, terminal results and visible decision vector, if any. Health values in game records are for auditing only.

## Reproduction

From rikhil/ run `sh season7/keelson/recipe.sh`. This rewrites the experiment records, [model](local.json), timings and [summary](report.json), then runs the replay tests on one CPU worker. All study seeds are in 2144500000–2144999999. Inference uses `createKeelson(model,side,pilot)` from [index.js](index.js), with the pilot created from models/vortex.json for each duel.
