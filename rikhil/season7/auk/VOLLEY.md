# Two-volley confirmation

The frozen Momentum correction runs in shadow until two tracks agree. For visible red circles of radius 10 or 14, the gate checks the distance from the interpolated previous body position, then inverts the travel estimate from Knot including launch carry. Each accepted track spans 2–7 ticks. Two launches 14–100 ticks apart must have estimated cruise speeds of at least 44 and differ by at most 4. The latch lasts for the rest of the duel. This timing rule approximates distinct volleys and can still admit a false match.

All schedules are fresh and both seats play each start. Scores count draws as half. Intervals use the existing paired bootstrap.

| Panel | Volley W/D/L | Haven2 W/D/L | Score change in percentage points | Changed games |
| --- | --- | --- | --- | --- |
| 46 other classes, five modes | 861/9/50 | 861/9/50 | 0 | 1/920 |
| Fixed Hunter and Predator, 14 modes | 578/3/91 | 580/0/92 | −0.07 [−2.60, +2.46] | 603/672 |
| Six screened rivals and two alternate openings, 14 modes | 808/1/87 | 751/0/145 | +6.42 [+4.52, +8.31] | 801/896 |

The one other-class change was against Sprayer. The earlier pair rule changed 16/920 on different starts. The hard panel targets Haven2 weaknesses selected on a separate 600-game screen. The fixed panel shows no clear gain. Keep this experimental.

The study used 5,576 games, 1,631,951 ticks and 447.699 worker seconds including screening. Separate timing on 11,252 replay frames gave median costs of 42.49 versus 37.44 microseconds per frame after two warmups and seven measured passes.

Run from rikhil with one worker. The study writes ignored run packets. The audit reads the five published volley JSON files.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test season7/auk/volley-test.js
node --single-threaded-gc --v8-pool-size=1 season7/auk/volley-study.js
node --single-threaded-gc --v8-pool-size=1 season7/auk/volley-audit.js
```
