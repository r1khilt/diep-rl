# Rudder

**Use [safe.json](safe.json) for the guarded version.** The independent confirmation below supports leaving Windrose in charge on stable two-tick deliveries. The original local.json is retained for the primary experiment.

Rudder is a movement controller for Triplet duels. It wraps frozen models/windrose.json, including its Switchback and Turnstile decisions. The wrapper receives delivered camera frames, the public arena side and the underlying controller. It has no opponent labels, simulator clock, transport profile or privileged coordinates.

## Detection and control

The old Turnstile detector depends on observing five regularly spaced releases. Rudder looks for three pairs of radius-14 circles whose distances from the visible opposing body are similar and whose separation is 31–47 camera pixels. Require distinct observations at least six ticks apart in a 100-tick window, projected toward us. Reject incompatible nearby shots. A gap in delivery can skip an entire pair without breaking the detector. Full-rate, every-other-tick and irregular histories select different movement parameters at first detection. This label stays fixed for the duel.

On visible frames, the policy combines distance control, periodic lateral motion, observed enemy velocity and the underlying pilot's movement. It preserves Windrose aim and firing. A camera health drop greater than 0.02 temporarily returns control to Windrose for the fitted recovery interval. The pilot continues to run on every frame. Hidden targets also return control immediately. There is no separate Twin policy.

## Reproduction

Use a clean checkout if you need to preserve existing experiment outputs. From rikhil/, run sequentially

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node --v8-pool-size=1 --single-threaded-gc --test --test-concurrency=1 test/rudder.test.js
node --v8-pool-size=1 --single-threaded-gc season7/rudder/search.js
node --v8-pool-size=1 --single-threaded-gc season7/rudder/fit.js 6 10
node --v8-pool-size=1 --single-threaded-gc season7/rudder/verify.js 8
node --v8-pool-size=1 --single-threaded-gc season7/rudder/audit.js
node --v8-pool-size=1 --single-threaded-gc season7/rudder/challenge.js
```

The initial 360-game screen compared nine alternatives against the same Windrose starts. A constant orbit produced 26 wins, 10 losses and zero draws, worse than Windrose's 26 wins, four losses and six draws. A periodic 40-tick strafe achieved 30 wins and six losses. Pausing after every short approach also underperformed at 24 wins and 12 losses.

Training evolved three populations for six generations. Per generation each candidate and the baseline played 24 games with balanced seats against the original Triplet and one new deterministic Wild mutation. Three elites continued. Rank by terminal result, a 0.12 penalty per loss, a normalized health term weighted by 0.09, and a signed speed bonus up to 0.09. The final candidate pool included generation champions, the last three elites and a basic strafe. After removing exact duplicates, each finalist played 96 new duels against the original and three fresh mutations. A winner needed a raw score gain over 2.5 percentage points or the policy reverted to Windrose for that regime. These selection results are optimistic.

## Verification design

The frozen comparison covers all 14 Polar conditions, the original opponent and seven previously unused Triplet mutations. Both actors play both seats at each of eight starts per cell. Arena, clean, far, loss and jitter were held out of fitting. Draws earn half a point. Intervals resample starts within modes with seats paired over 4,000 draws. They reflect uncertainty for this panel, and the subgroups are exploratory. Loss/draw/win conversion grids index Windrose first, then Rudder.

The separate adversarial challenge trains three lines against Windrose only, starting from the original and two legal alternative builds. Each generation compares an incumbent and five mutations on the same ten starts with both seats. Select by terminal result plus 0.12 times remaining health difference divided by 178. Rudder remains frozen. After four generations, both agents play the resulting challengers on fresh seeds. The timing audit replays the same Windrose-generated camera streams through both controllers. This measures off-policy computation time rather than simulator throughput.

## Frozen results

| Panel | Windrose W/L/D | Rudder W/L/D | Windrose points | Rudder points | Paired gain, pp [95%] |
|---|---:|---:|---:|---:|---:|
| All 896 starts | 1266/224/302 | 1523/246/23 | 79.07% | 85.63% | +6.56 [4.55, 8.51] |
| Seven held policies | 1127/176/265 | 1342/204/22 | 80.33% | 86.29% | +5.96 [3.76, 8.10] |
| Five held modes | 440/77/123 | 530/95/15 | 78.36% | 83.98% | +5.63 [2.11, 9.14] |

Rudder changed movement in 1,743 of 1,792 Triplet games. It turned 249 Windrose draws into wins and 31 draws into losses. It also turned 146 losses into wins and 137 wins into losses. Overall losses rose by 22. Average duel length fell from 34.47 to 21.20 seconds. This is attractive for a half-point draw objective. The higher loss count matters for elimination play.

No trigger fired across 344 other-class controls including Twin, Hunter, Sprayer and Spread Shot. The sample does not rule out future misclassification. The seven-round timing audit measured median CPU cost of 91.19 microseconds per delivered frame with Rudder and 88.71 for Windrose. Median wall times were 61.08 and 61.00 microseconds and p95 wall times were 255.79 and 258.87. Timing depends on machine load and these small differences should be treated cautiously.

## Integration

Load safe.json as the rudder key on Windrose. Construct the wrapper outside the existing layers. The exported factory in index.js receives the bare Rudder configuration, arena side and already constructed Windrose controller. Example dispatcher branch

```js
if (weights.rudder) {
  const {rudder, ...base} = weights
  return createRudder(rudder, side, createAgent(base, side))
}
```

For the timing comparison, run `node --v8-pool-size=1 --single-threaded-gc season7/rudder/ablate.js` after verify.js. It reuses the even-seed subset of the matched positions. It forces the original or deferred Turnstile timing within Switchback while preserving Windrose's other layers. These are additional simulations only for the two timing arms.

Rudder scored 86.55% (769 wins, 114 losses, 13 draws) on the 448-start timing comparison. Windrose scored 79.69%. Original Turnstile timing scored 77.34% and deferring it scored 78.91%, corresponding to Rudder gains of 9.21 [6.19, 12.28] and 7.65 [4.85, 10.55] percentage points.

Against the three challengers evolved directly against Windrose, the primary policy gained 5.49 points [1.88, 9.03] on 360 paired starts, scoring 75.76% (537 wins, 166 losses, 17 draws) against Windrose's 70.28% (450 wins, 158 losses, 112 draws). Full-rate conditions gained 14.93 points. Sampled conditions lost 7.18 points [−13.66, −0.93]. This loss motivates an independent confirmation with the sampled override disabled. The original local.json remains frozen.

## Independent sampled-delivery check

Run `node --v8-pool-size=1 --single-threaded-gc season7/rudder/safe.js 6` after challenge.js. The separate safe.json configuration keeps Windrose when **all observed inter-frame intervals through first detection were exactly two ticks**. A full-rate prefix has all one-tick intervals. All other histories are irregular. No changes depend on transport labels or later frames. confirmation.json groups outcomes both by experiment mode and by actual observed cadence. The latter groups can contain only one seat from some starts.

The trial uses 1,008 previously unused starts across all modes, the original Triplet, three adversarial challengers and eight new Wild mutations. Since every policy shares the same pre-detection actions, the conservative result equals the observed Windrose trajectory on sampled prefixes and the observed Rudder trajectory otherwise. The script asserts equal detection times and categories, and directly replays the conservative policy on both seats for every sixteenth seed, checking exact result, ticks, HP and intervention counts. The simulation ledger includes those direct replays only once.

### Recommendation

Use safe.json. The primary variant lost 4.96 percentage points [−8.00, −1.87] on the 554 seat games with actual two-tick camera histories. Disabling this branch gained 1.36 points [0.52, 2.23] overall relative to primary Rudder. All 126 direct replays of the conservative wrapper matched the reused trajectories.

| Observed history | Games per policy | Windrose | Original Rudder | Conservative Rudder |
|---|---:|---:|---:|---:|
| One tick | 703 | 82.72% | 90.83% | 90.83% |
| Two ticks | 554 | 93.23% | 88.27% | 93.23% |
| Irregular | 696 | 69.54% | 73.92% | 73.92% |
| No recognition | 63 | 79.37% | 79.37% | 79.37% |
| All | 2,016 | 80.95% | 83.93% | 85.29% |

Conservative Rudder gained 4.34 points [2.63, 6.08] against Windrose. It recorded 1,706 wins, 283 losses and 27 draws versus 1,497 wins, 249 losses and 270 draws. The gain comes with 34 additional losses. Against eight fresh mutations it gained 2.86 points [0.97, 4.76]. Against the three evolved challengers on fresh starts it gained 7.14 [2.88, 11.11]. The confidence intervals do not account for future opponent distribution shifts. Timing measurements above describe the original wrapper with its sampled branch active. The conservative configuration skips the movement calculation on those frames.

Run `node season7/rudder/archive.js` to reconstruct the paired confirmation scores and usage from [published records](records.json). To reproduce the record export in a disposable checkout, run the screen and confirmation commands first, then use `node season7/rudder/archive.js export`. This verifies the conditional result for every seat against the original trajectories.

### Simulation ledger

| Stage | Simulations | Ticks |
|---|---:|---:|
| Screen | 360 | 220,108 |
| Evolution and selection | 6,624 | 4,321,842 |
| Primary verification | 3,584 | 2,493,890 |
| Other-class controls | 344 | 105,120 |
| Timing streams | 24 | 10,796 |
| Adversary training | 1,440 | 1,246,667 |
| Adversary verification | 1,440 | 1,078,201 |
| Timing ablation, new arms | 1,792 | 1,408,794 |
| Conservative confirmation including replay checks | 4,158 | 2,701,956 |
| Total | 19,766 | 13,587,374 |

All results use the local simulator. The ledger excludes unit tests, repeated timing passes over stored frames and any virtual scores from reusing matched trajectories.
