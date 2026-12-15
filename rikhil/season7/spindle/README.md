# Spindle

**Keep Rapid 5 unchanged for the standard field.** The camera-based intercept helped against three stock Auto Gunner openings. It did not establish an improvement on the original first-wave rival or five variants of that rival.

| Opponent | Games per arm | Rapid 5 | Spindle | Change in percentage points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Original Auto Gunner, fresh layouts | 448 | 97.32% | 98.21% | +0.89 [−0.78, 2.57] |
| Five mutations of that rival | 560 | 97.77% | 97.95% | +0.18 [−1.25, 1.61] |
| Three stock openings | 336 | 84.08% | 89.73% | +5.65 [2.08, 9.52] |
| Eight other classes | 448 | 97.66% | 97.66% | No activations |

The fastest stock opening gained 8.93 points, the mobile opening 4.46, and the heavy opening 3.57. On the original rival, wins by tick 350 rose from 359 to 407 but losses by that tick also rose from zero to six. Scores award half a point for a draw. The 95% intervals resample whole two-seat layouts within each opponent and setting 4,000 times. They describe simulated starts on these fixed rosters.

Spindle retains the frozen pilot's aim. It requires a visible round body and two sizes of newly launched rounds. Small satellites and large projectiles veto the response. A smoothed angular velocity estimate bends the target's predicted path. Movement follows this interception point with lateral damping. The selected arm predicts up to 36 ticks ahead and blends a small part of Rapid 5's original command. Use `createSpindle(params,side,pilot)` with [local.json](local.json). No simulator state or label reaches the actor.

The development screen selected the highest score of six arms, 111.5/112 against 105/112 for Rapid 5. The selection and confirmation blocks used distinct seeds. All 14 settings and both seats were balanced. [report.json](report.json) covers 4,368 comparison duels and 1,146,629 ticks. A separate [survey](probe.json) of 43 first-wave rivals added 688 duels and 235,806 ticks. Its eight settings per rival were for identifying follow-up questions only.

Run the following commands from `rikhil/` with simulator dependencies built.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node --v8-pool-size=1 --single-threaded-gc season7/spindle/run.js screen freeze repeat novel opening control
node --v8-pool-size=1 --single-threaded-gc season7/spindle/report.js
node --v8-pool-size=1 --single-threaded-gc season7/spindle/probe.js
node --v8-pool-size=1 --single-threaded-gc --test --test-concurrency=1 test/spindle.test.js
```
