# Eddyline • intercepting Factory with a speed-two Spread Shot

**Zenith improved from 60.88% to 65.22% on 1,600 fresh paired cases against Corona and School.** Corona accounted for most of the gain. HeliosPress gained 3.20 points on independent starts. The result against seven other Factory variants is inconclusive. All games were local simulator duels.

| Panel | Cases per arm | Base W/L/D | Eddyline W/L/D | Change in points, 95% interval |
|---|---:|---|---|---:|
| Zenith vs Corona | 800 | 399/399/2 | 454/345/1 | +6.81 [3.25, 10.44] |
| Zenith vs School | 800 | 574/226/0 | 588/210/2 | +1.88 [−1.00, 4.69] |
| Zenith vs both | 1,600 | 973/625/2 | 1,042/555/3 | +4.34 [2.06, 6.69] |
| Zenith vs seven other variants | 1,120 | 967/153/0 | 979/141/0 | +1.07 [−0.63, 2.77] |
| HeliosPress vs both | 1,000 | 608/392/0 | 640/360/0 | +3.20 [0.10, 6.30] |

The other variants are General, Champion, League, Class and Reserve from trainingLines(), plus Kitehawk and Pursuit. Some share ancestry with School. All panels weight ten conditions equally (center, arena, open, clean, physics, half, near, jitter, burst and loss) and include both seats. Each win earns one point and a draw half through 1,500 ticks. Intervals use 4,000 stratified bootstrap samples of two-seat starts within each fixed opponent and condition. All subgroup comparisons are exploratory.

Delivery matters. Zenith gained 11.25 points under jitter and 12.50 under loss, but only 0.63 on the large populated clean layout. Clean remains a weakness at 19.38% against the familiar pair. Do not extrapolate these scores to online play.

## Policy and API

Use **equip(pilot)** and **createEddylineAgent(packet, side, createAgent)** from playable.js. The wrapper retains the original pilot and its fixed 0/7/7/7/2/6/4/0 build. Juno, Zenith and HeliosPress share that build. Juno wrapper compatibility is tested separately from the measured strength panels. Runtime dependencies are index.js, local.json and the existing builds module.

A visible hostile square hull and a round escort in the same camera frame trigger the maneuver. The pilot continues to act on every unique frame. For the first four ticks the controller steers directly toward the hull. Then it aims movement toward the body position projected 97 ticks forward at smoothed observed velocity, clipped at the map boundary. Steering combines this direction with a pull toward the map center and the original pilot's movement. It returns control at close range, during long gaps in target visibility or after 247 ticks. Aim and fire remain unchanged. The final policy makes no decision based on identity, start seed, seat, terminal health or an evaluation schedule.

## Training and selection

1. A 120-game diagnostic sample revealed a widening gap. At tick 160 the visible hull averaged 617 pixels away in losses versus 529 in wins still running with visible targets. This comparison is conditional on visibility and survival.
2. Replay 15 candidate openings plus Zenith from the same 120 starts and seats. Every arm receives the same camera prefix up to the first Factory signature. Retaining fire and taking an inside line scored 5 points above Zenith. Retreating or withholding fire generally hurt. A separate 600-case comparison of that opening gained 1.67 [−2.17, 5.50]. This extra panel arose because the first shortlist calculation omitted neutral defaults on two features. The corrected nomination requires exactly six distinct candidates and uses fresh starts.
3. Evolve 12 candidates plus the unchanged pilot for 16 generations. Each generation uses 40 fresh matched cases. Retain four elites by signed terminal outcomes, weighted 1.2 for Corona and 1 for School, with up to an 8% bonus to the magnitude for early finishes. Recombine and mutate steering, timing, heat response and approach parameters. These fresh opponents are frozen for every paired rollout.
4. Select six diverse maneuvers by repeated elite placements and paired gains. Replay 600 independent opening contexts under all six and the unchanged pilot. Fit shallow decision trees to paired terminal gains, penalizing switches that frequently exchange wins and losses. Use five folds that keep every start and both seats together. The constant policy gained 31 points of game credit on 600 out-of-fold cases versus 12 for each conditional tree. Its winning arm came from the first generation. The conditional pressure response, lateral sweep and opening classifier were unnecessary in this fit.
5. Freeze before the primary, transfer and HeliosPress panels. The stored game tuples contain terminal sign, ticks and changed commands. Timing replays 5,037 delivered frames across twenty tapes, with five alternating repetitions after warmup. Median process CPU time per frame was 56.29 µs for Zenith and 64.68 for Eddyline on that run.

## Independent component checks

Over 600 additional paired cases, Zenith scored 60.25% and frozen Eddyline scored 66.25%, a gain of 6.00 points [1.83, 10.17]. Removing the inward pull scored 65.67%. Removing trajectory lead gave 63.67%, ending at tick 126 gave 64.33%, and eliminating pilot steering from the intercept gave 67.25%. The original screening opening scored 65.33%. Differences among these variants warrant further comparison. No re-selection followed this check.

## Reproduction

From rikhil/ run `sh season7/eddyline/recipe.sh` to regenerate the study serially. Quick checks are `node --single-threaded --single-threaded-gc --test --test-concurrency=1 test/eddyline.test.js` and `node season7/eddyline/report.js primary transfer helios`. The recorded study totals **27,400 games and 8,378,972 simulator ticks** excluding timing. The timing tapes use separate starts.
