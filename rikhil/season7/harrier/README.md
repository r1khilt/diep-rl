# Harrier

This is direct policy search over a dynamic movement scorer. It keeps Polar
running throughout a duel. Bastion's tracker must first see both the opposing
square and a minion. For each camera sample the scorer projects the pilot
along eight inertial courses, predicts nearby minion positions and penalizes
proximity, obstructed approaches, wall contact and distance from a preferred
range. It rewards agreement with Polar and a small amount of course persistence.
Each frame can change the choice. Stale target tracks and irregular sampling
revert to Polar. The deployed arms leave Polar's aim intact.

Use `createHarrier(weights,side,base)` from `index.js` with a fresh Polar
pilot as base. The `local.json` export includes the entire parent. In the
shared agent factory dispatch before Bastion and strip only `harrier` before
constructing the parent. The standalone runner calls this wrapper directly.

## Training

From `rikhil/` with Node 26 use the following commands. Outputs go to stdout.
The second and third stages load checked-in prior panels by name. Redirect
to temporary files and compare before replacing any prior panel.

```sh
node season7/harrier/run.js
node season7/harrier/score.js search
node season7/harrier/refine.js
node season7/harrier/score.js refined
node season7/harrier/check.js model
node season7/harrier/check.js
node --test test/harrier.test.js
```

For an independent larger replication use a fresh output directory.

```sh
node season7/harrier/scale.js runs/harrier-replica 96
```

The replication uses three workers, disjoint seeds and 96, 192 and 384 starts
in successive stages. The command writes raw panels and a small policy object
to the directory and the comparison report to stdout. This larger run is a
recipe only. Raw records are [outcome, ticks] in the order of `plan(spec)`.

Both seats share each start across all candidates and opponents. Fast means
full rate and zero added delay. Slow means every other frame with two ticks
of command delay. Both seats use the same channel in open spread with a
1,500 tick cap. Draws receive half a point. Each rate learns separately.

The first 12 starts compared seven candidate tactics and Polar against Quay,
Pincer and Scaled. Steer led at full rate and Shadow led at half rate. The
next 20 starts compared the top two, a blend, wider spacing, stronger parent
adherence and Polar. We froze the best non-parent at each rate to measure
the intervention. Wide scored 58.75% versus Polar's 56.67% at full rate.
Follow scored 68.33% versus 69.17% at half rate. The final comparison used
32 fresh starts with Shield, Citadel and Formation as additional held-out
pilots. These pilots share the Factory class and some policy ancestry with
the training pilots. Intervals resample whole starts 4,000 times and are
descriptive, without multiplicity corrections.

## Pilot results

| Fresh starts | Harrier | Polar | Bastion | Harrier minus Polar, 95% interval in points |
|---|---:|---:|---:|---:|
| Fast, familiar opponents | 78.13% | 76.04% | 76.04% | +2.08 [+0.52, +4.17] |
| Fast, unseen opponents | 90.63% | 90.10% | 90.10% | +0.52 [−1.04, +2.60] |
| Slow, familiar opponents | 75.00% | 76.82% | 76.82% | −1.82 [−5.99, +2.34] |
| Slow, unseen opponents | 86.46% | 87.50% | 87.50% | −1.04 [−5.21, +3.13] |

The full-rate advantage on familiar opponents was four extra wins in 192
assignments. It did not clearly transfer to the unseen opponents. Keep Polar
at half rate. The new pilot remains experimental. These open starts rarely
drew and provide little evidence on long stalemates.

| Panel | Scheduled games | Ticks |
|---|---:|---:|
| Search | 1,152 | 271,462 |
| Refinement | 1,440 | 359,043 |
| Comparison | 2,304 | 449,331 |
| Total | 4,896 | 1,079,836 |

Counts exclude test replays. Different policies can yield identical trajectories.
