# Ray • full-rate Factory study for Strand

**Keep Strand.** Planning an inside turn won nine extra primary games and two extra transfer games. Both differences were small enough to be explained by the choice of starts. Redirecting the second wing of Spread Shot reduced scores on both panels.

| Fresh comparison | Cases per arm | Strand | Candidate | Change in percentage points, paired 95% interval |
|---|---:|---:|---:|---:|
| Steering on School, Champion and League | 1,200 | 76.96% | 77.71% | +0.75 [−0.67, +2.04] |
| Steering on School alone | 400 | 57.25% | 58.25% | +1.00 [−1.75, +3.75] |
| Steering on Champion alone | 400 | 78.88% | 80.25% | +1.38 [−0.88, +3.50] |
| Steering on League alone | 400 | 94.75% | 94.63% | −0.13 [−2.00, +1.75] |
| Steering on five other opponents | 1,000 | 74.80% | 75.00% | +0.20 [−1.20, +1.70] |
| Wing swap on School, Champion and League | 900 | 75.67% | 75.17% | −0.50 [−1.67, +0.72] |
| Wing swap on School alone | 300 | 57.33% | 55.00% | −2.33 [−5.00, +0.33] |
| Wing swap on five other opponents | 750 | 75.13% | 74.13% | −1.00 [−2.53, +0.53] |

The two primary panels use independent starts. The other five Factory actors are General, Class, Reserve, Kitehawk and Pursuit. The first three and the two primary evolved lines come from the training roster returned by trainingLines(). No external assessment packet enters the study. Kitehawk and Pursuit share ancestry with School. No transfer actor was used for fitting or selection. Each opponent receives both seats of identical starts across five equally weighted full-rate conditions (center, arena, physics, open, clean). A win earns one point and a draw half after 1,500 ticks. Intervals use 4,000 bootstrap draws of complete two-seat starts within opponent and condition. They do not adjust for multiple subgroup comparisons.

## Three ideas tested

* **Travel gaps and inside turns.** The first 1,200 games compared nine movement variants with Strand. A 54-game camera probe showed long chases in lost games. The next 3,120 games tested predicted projectile paths, escort approach, spacing and travel direction. The strongest large-arena results came from cutting toward the inside of the Factory's projected turn. A final 3,120-game screen selected the highest terminal score on 240 matched open and clean cases. That 5.83-point screening gain shrank to 1.88 [−1.25, +5.21] on 480 fresh large-arena cases. Large-arena transfer gained 0.50 [−3.25, +4.00] on 400 cases.
* **Learned motion.** Collect 300 games and sample visible positions every five ticks. Fit three sets of 38 depth-four gradient-boosted trees for 12, 28 and 48 ticks ahead, reflecting both map axes into a shared velocity frame. Features include distance to padded boundaries, short and long velocity estimates, friendly pellet density near the target and escort count. On the last 60 games, mean absolute position error per axis fell from 16.49, 43.77 and 79.16 pixels with a 65% velocity extrapolation to 11.09, 33.41 and 58.76. These errors exclude frames without a visible future target. Full replacement aim scored 50% against Strand's 74.44% in the 2,160-game guide screen. Bounded and speed-conditioned corrections in 3,600 further games did not displace the movement-only finalist. The tree model is retained for replication.
* **Wing swap.** A separate 3,000-game screen compared nine rules. An observed release clock estimates the firing pair. The correction switches which wing carries the pilot's intended bearing if the other wing can better cover a projected escort. Camera motion is compensated approximately. Scatter, clock errors and recoil can change the realized path. The best variant gained 2.33 points on the screen and regressed on both subsequent panels.

## Controller and runtime

Use createRayAgent(Strand, side, createAgent) from playable.js. No registry entry is needed. Only local.json, index.js and the existing builds module are required for this wrapper. After observing a hostile square of radius 31 and a radius-17 escort together, the policy reassesses nine movement choices every four ticks. A 60-tick linear projection is shifted inward by up to 320 pixels. Cost includes range, vertical visibility, wall clearance and agreement with Strand. Ray defers within 420 pixels, after more than 40 ticks of lost contact, after any camera gap and on maps under 3,900 units. Its fitted hazard weights are zero, so projectile tracking is skipped at runtime. All signals are local to the delivered camera and known map size.

Steering changed movement in 393 primary and 325 transfer games. For a second independent prototype use paired(params, pilot) in pair/index.js with pair/local.json. Its aim changed in 306 primary and 280 transfer games. Both retain Strand's internal state throughout.

The movement study replayed 5,665 frames from 20 identical tapes per player. Median CPU time was 49.29 µs/frame for Strand and 50.04 for Ray. The second study replayed 6,754 frames and measured 48.99 and 51.21 respectively. Each measurement uses five alternating repetitions after warmup. Raw result tuples contain terminal sign, ticks and the active wrapper's usage counter. On maps that simply return Strand the last field is Strand's own counter. The report excludes those maps when counting Ray interventions.

## Reproduction

From rikhil/ run `sh season7/ray/recipe.sh` to rebuild all local artifacts serially. For quick verification use `node --single-threaded --single-threaded-gc --test --test-concurrency=1 test/ray.test.js` and `node season7/ray/report.js primary transfer pair/confirm pair/cross`. Archived comparisons, motion collection and probe total **24,254 simulated games and 7,808,667 ticks**, excluding timing and a one-game radius inspection. Screens have selection bias. These are offline simulator measurements.
