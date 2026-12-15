# Weir

This study targets Gunner Trapper on top of the Haven2 export from season7/sirocco/recipe.js. The wrapper reads delivered camera frames. Only the match runner uses simulator audit state for termination and scoring.

## What failed

The six-class survey found 101 wins in 112 games against Gunner Trapper. None of the 11 lost games came within 190 camera pixels of a visible rival after recognition. Several spent hundreds of ticks without a visible opponent. The other five trap classes had at least 108 wins each. A screen tested pursuit, lead, circling and recovery from occlusion. In that panel the frozen pilot won 50 of 56 games. Direct pursuit won 34, a hard rush won 32 and moving only during occlusion won 49.

Next a six-generation evolutionary search tested movement, timing and aim jointly. It ranked candidates by terminal result with small health and signed speed bonuses, then reranked surviving variants on new seeds. No setting cleared a two-point raw score improvement per delivery group. Some proposals made no effective changes because both movement and aim were suppressed. The first-stage local.json therefore preserves Haven2. It is retained for reproduction only.

## Collision planner

The second approach preserves the pilot's firing and aim. A radius-15 triangle and a radius-7 circle close in time identify Gunner Trapper. A different class signature, such as Auto Trapper, keeps the pilot in control. Positions use absolute coordinates reconstructed from the camera grid. Greedy one-to-one matching compares candidate displacements against prior velocity estimates. The planner estimates a separate decaying trajectory for traps and a decaying launch impulse plus cruise velocity for small circles.

Each decision compares all nine movement commands. The planner charges for the largest projected overlap with each visible object over a finite horizon. It credits only coasting until the estimated delay elapses, then adds directional acceleration. If the original movement avoids significant risk, it stays unchanged. The selected rule balances movement continuity, distance, lateral motion, wall pressure and projected collisions. It activates only for irregular delivered intervals. Stable full-rate and every-other-tick streams retain Haven2. The controller has no delivery labels and can change its cadence classification when a new gap appears.

Training on short, burst, uneven and jittered delivery screened 17 planners and the baseline. Four alternatives advanced to 240 new games each. A second selection panel against five new mutants and the original compared all finalists by delivery group. The threshold for adopting a branch was a 1.6 percentage point raw gain. On this development panel the irregular branch scored 249 wins in 288 games versus 242 for Haven2. The actual frozen candidate is selected.json.

## Reproduction

Use a clean copy to preserve prior results. From rikhil/ run sequentially

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/weir.test.js
for step in survey screen fit; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/weir/$step.js
done
for step in tune select; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 --import ./season7/weir/meter.js season7/weir/$step.js
done
node --single-threaded --single-threaded-gc --v8-pool-size=1 --import ./season7/weir/meter.js season7/weir/verify.js 10
for step in audit challenge tidefit tidecheck probe learn confirm learncost; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 --import ./season7/weir/meter.js season7/weir/$step.js
done
node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/weir/report.js
```

To study the candidate outside these scripts, pass selected.json, arena side and an already constructed Haven2 pilot to createWeir from index.js. All controllers run in a single simulation process. Timing and CPU samples are machine dependent. Fixed seeds, policy weights and outcomes should be reproducible on the pinned simulator.

## Verification design

The primary panel crosses all 14 Polar modes with 10 opponents and 10 fresh starts per cell. The original and nine unseen Wild mutations play both seats against each policy. Arena, near, physics and loss are held out of training. Three additional lines independently evolve against Haven2 alone using five generations of six policies over ten paired starts per generation. A separate 12-mode comparison then evaluates those three challengers on fresh starts. Each run caps at 1,500 ticks and a draw earns half a point. Intervals resample 4,000 times within modes, keeping both seats together. They describe the sampled mix and do not correct for repeated subgroup comparisons.

## Results and follow-up design

Keep Haven2 for general use. The collision planner changed actions in 779 of 2,800 paired games. It converted 33 losses to wins but reversed 37 wins. On the evolved challengers its modest advantage also remained inconclusive.

| Panel | Haven2 W/L/D | Candidate W/L/D | Score difference in percentage points (95% interval) |
| --- | --- | --- | --- |
| Collision planner | 2668/121/11 | 2666/125/9 | −0.11 [−0.73, +0.48] |
| Collision planner against challengers | 1027/47/6 | 1032/43/5 | +0.42 [−0.51, +1.34] |
| Fixed aiming delay | 831/284/5 | 767/348/5 | −5.71 [−8.48, −2.86] |

Burst delivery accounted for 51 of 132 nonwins in the first baseline. A second search compared 27 alternatives with keeping the pilot. After a gap of at least five ticks the selected tide.json changes aim using an eight-tick delay estimate. Its development gain of 11.46 points failed to generalize. The reduced-delay profile lost 29.64 points despite a gain of 7.14 points on centerLoss. These profiles are simulator stress tests.

The learned.json variant waits for at least 36 frames and tick 70. At the first eligible decision it uses the camera history, lag fit and health to choose between unchanged control and three aiming delays (4.5, 7.8 or 10 ticks). Each eligible training start and seat is replayed under every choice with identical prefix features. Three ridge regressions predict the point gain over unchanged control. The largest prediction must exceed 0.025. The decision is fixed for that duel. Development folds group both seats by seed. Confirmation crosses eight opponents including seven new variants with six delivery profiles and 14 new starts per cell. Both arms play both seats. The offsetLoss and longBurst profiles were excluded from fitting.

The fit took 2,497 games. Across 619 eligible cases, grouped cross-validation returned 463.5 points against 464.5 for unchanged control. The frozen selector altered 343 of 1,344 confirmation games. It scored 1048/289/7 W/L/D versus 1053/283/8 for Haven2, a difference of −0.41 points [−1.49, +0.71] on the percentage scale. The two unseen profiles gave +0.33 [−0.67, +1.34] and the seven unseen opponents gave −0.81 [−1.96, +0.34]. Neither subset supports deployment. To replay this variant, supply learned.json to createWeir in place of selected.json.

## Specificity and cost

Each separate 48-class audit contained 752 off-target games. None produced a changed action. The collision planner, fixed delay and learned selector changed actions in 8, 4 and 1 of their 16 Gunner Trapper games respectively. These are small samples across four delivery profiles. Seven timed replays of 32 streams per audit yielded the following median process CPU microseconds per decision. Small differences can reflect timing noise.

| Audit | Haven2 | Wrapper |
| --- | ---: | ---: |
| Collision | 72.97 | 72.56 |
| Fixed delay | 73.74 | 73.43 |
| Learned delay | 72.66 | 76.89 |

ledger.json counts 35,777 simulations and 11,854,000 ticks including 96 timing streams. Repeated inference passes and unit tests add no games to this count. Metered scripts consumed 2,782.29 process CPU seconds including inference. The initial survey, screen and pursuit fit were unmetered. Early scripts used single-threaded garbage collection and one V8 pool worker before the additional single-threaded flag was applied throughout the recipe.
