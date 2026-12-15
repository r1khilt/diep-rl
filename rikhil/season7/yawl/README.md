# Yawl

Yawl tests local corrections on top of Variable, a Haven2 variant. It uses only the supplied frame and the existing pilot's controls. The fixed research candidate in local.json uses learned aim for Auto 5 and outward movement for Streamliner. The model does not receive a class label, connection profile, opponent controls, health or future observations at inference.

## Recognition

The two scouting passes each used 648 Variable games against 48 classes and six extra openings. Each row stores seed, outcome, ticks, remaining health on both sides, changed calls and the first detection with timestamp if any. The first detector confused similar launch distances, including Hunter and Predator. Requiring a sequence of distances and narrowing pair separation still triggered on 11 of 12 Spread Shot controls. The last detector vetoes a central radius-14 launch and excludes simultaneous launches from its Streamliner test. It can miss the target or identify another class. The reported action differences measure downstream intervention, not recognizer accuracy.

## Learning and selection

learn.js fits two separate ridge regressions with penalty 20 on visible motion from 240 Variable games against two originals and eight mutated pilots. A training label is displacement per tick along one axis over 6 to 32 ticks. Track history uses only delivered frames. The two class models received 163,658 and 47,750 axis samples respectively. These correlated observations do not count as independent games. Eight features model velocity, acceleration, travel time, cross-axis speed and wall position. The phase filter from Drift estimates the next controllable fan group. Predicted motion adjusts the bearing of that group. The separate movement option adds a radial vector to the prior's movement and rounds the normalized result to legal discrete input.

The development comparison used 192 games per arm with matched starts and seats, two originals and six new mutations. An interrupted development attempt used fractional movements. The archive includes the complete rerun after rounding and excludes duplicate partial attempts.

| Arm | Auto 5 W/D/L | Streamliner W/D/L |
| --- | --- | --- |
| Variable | 87/3/6 | 85/0/11 |
| Learned aim | 88/3/5 | 86/0/10 |
| Auk constant-velocity aim | 87/3/6 | 88/0/8 |
| Approach | 86/3/7 | 85/0/11 |
| Retreat | 85/5/6 | 90/0/6 |
| Learned aim and approach | 87/3/6 | 85/0/11 |

The best development score within each class determined the frozen combination. The evaluation separates two originals from eight new mutations and two alternate openings. The openings appeared during recognition scouting. Both target panels use 14 modes and both seats. The 46-class control uses four modes and one start per cell. Each interval resamples starts within opponent and mode, keeping seats together. It describes uncertainty over starts for this fixed roster.

## Results

Scores count draws as half. Deltas are percentage points against Variable with paired 95% bootstrap intervals. Haven2 matched Variable's target-panel scores.

| Panel | Variable W/D/L | Yawl W/D/L | Delta |
| --- | --- | --- | --- |
| Originals | 257/0/23 | 261/0/19 | +1.43 [−0.71, +3.57] |
| Mutations and alternate openings | 517/4/39 | 528/5/27 | +2.05 [+0.80, +3.21] |
| Eight new mutations alone | 408/4/36 | 418/5/25 | +2.34 [+0.89, +3.79] |
| Auto 5 mutations | 202/4/18 | 213/2/9 | +4.46 [+2.68, +6.25] |
| Streamliner mutations | 206/0/18 | 205/3/16 | +0.22 [−2.01, +2.23] |
| Other classes | 345/4/19 | 345/4/19 | 0 |

The learned Auto 5 correction is the strongest candidate for replication. The Streamliner gain on the original pilot did not clearly generalize. Yawl changed one of 368 other-class games, an Auto 3 win that finished one tick sooner. This small check cannot establish zero risk. Keep the candidate opt-in. The audit compares the first four fields for games without intervention because the fifth field records the outermost controller's change count. Variable has its own pre-existing corrections.

The archive covers 5,944 games and 2,193,687 ticks. The 4,648 games after scouting took 599.676 worker seconds. Timing replays used 15,281 identical frames from 56 clips, with two warmups and seven measured passes in alternating order. Median controller cost was 88.81 microseconds per frame for Yawl and 75.10 for Variable, an 18.3% increase. Timing replays are excluded from game counts.

## Reproduce

Use Node in the [project checkout](../../README.md#setup) from `rikhil/`. The registry accepts `{...Variable, yawl: read('season7/yawl/local.json')}` for the two-part candidate. For the separate Auto 5 experiment, `attach(Variable)` from [replicate.js](replicate.js) installs only the fitted aim.

```sh
node season7/yawl/audit.js
node --test --test-concurrency=1 test/yawl.test.js test/yawl-replay.test.js
```

In a disposable checkout, regenerate the observations, fit and comparisons in this order. The original experiments were run on a single CPU worker. Timings vary across hosts.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/yawl/scout.js
node season7/yawl/learn.js
node season7/yawl/trials.js
node season7/yawl/verify.js
node season7/yawl/cost.js
node season7/yawl/audit.js
node season7/yawl/replicate.js run repeat field
```

## Auto 5 replication

Freezing only the learned Auto 5 correction produced a much smaller gain on ten additional Auto 5 controllers. Each pilot played seven starts and both seats under all 14 settings, or 1,960 games. Variable recorded 1,871 wins, 65 losses and 24 draws (96.07%). Forecast had 1,877 wins, 63 losses and 20 draws (96.28%). The paired change was +0.20 points with a 95% interval of [−0.28, +0.69]. Fourteen losses and four draws became wins. Twelve wins became losses. The full score, health or duration record changed in 691 games.

The winning change on four mutations did not replicate convincingly on ten others. This reinforces the decision to keep the weights available for research and leave the default pilot unchanged.

On the 47 remaining classes, the two controllers played 2,632 games each under all 14 settings. One complete record changed. Against Spread Shot a win became a loss. The scored difference was −0.038 points. The false activation is enough to reject the idea that unrelated classes are guaranteed to be unaffected.
