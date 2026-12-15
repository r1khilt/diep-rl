# Surge

Surge learns when to rotate a frozen Facets movement command. It estimates range, closing speed, nearest hazard pressure, pressure change and left/right density from rounded visible objects. The two six-coefficient heads include a bias. A visible square Factory body or radius-17 minion latches the second head. A bounded continuous rotation accumulates fractional key steps over time. The wrapper preserves the pilot's aim and firing outputs and never reads the opponent name, simulator audit, seed or latency setting.

Mirrored evolution strategies perturb all six active coefficients with random signs. Each positive/negative pair plays the same opponent on the same seed in both seats. The normalized return-difference gradient updates the mean with decay. Training rewards terminal result plus 0.25 times remaining HP margin divided by 180, using 800 ticks and a mixture of lag and standard games. Evaluation scores wins and half draws only, with matched 1,500-tick limits, one tick each of input and camera delay and one tick of jitter. Orbitals, Polar and Balanced Quay are withheld from training.

Run from rikhil after normal simulator setup. Each command uses one simulation loop. The two training jobs can run independently. The two evaluation jobs need both checkpoint files under runs/s7.

```sh
node season7/surge/run.js spread 0 8 4
node season7/surge/run.js factory 2 8 4
node season7/surge/eval.js spread 0 2 8 0
node season7/surge/eval.js spread 0 2 8 1
node season7/surge/eval.js factory 0 2 8
node --test test/surge.test.js
```

Larger independent cloud replicate, 8,192 training games and 1,536 evaluation games. Use a fresh batch number from 3 through 79 for each replicate. Arguments after family are batch, generations and perturbation pairs. Evaluation takes the two training batch IDs and starts per opponent. Optional final shard 0 or 1 splits the opponent list by parity. Collect surge-*.json outputs before releasing workers.

```sh
node season7/surge/run.js spread 3 64 16
node season7/surge/run.js factory 3 64 16
node season7/surge/eval.js spread 3 3 64
node season7/surge/eval.js factory 3 3 64
```

For standalone injection, pass createSurge({surge: report.w}, side, createAgent(facets, side)) as the acting function, where facets is models/facets.json and report is either evaluation JSON. Use the unchanged Facets build. No shared agent registration is required.

## Pilot decision

Keep Facets. The [paired report](pilot.json) includes the learned weights and outcomes. Training used 256 games and 124,454 ticks. Evaluation used 192 games and 133,225 ticks. An additional 256 diagnostic training games (52,612 ticks) were discarded because the initial Factory detector missed the square silhouette, leaving that head at zero. Spread training used the original detector, which sees the same round bodies in these Spread games. The corrected Factory run used batch 2.

| Opponent | Facets W/L/D | Surge W/L/D |
|---|---|---|
| Aurora | 9/5/2 | 9/3/4 |
| Facets | 7/7/2 | 4/11/1 |
| Quay | 16/0/0 | 16/0/0 |
| Orbitals | 10/5/1 | 8/7/1 |
| Polar | 5/5/6 | 4/8/4 |
| Balanced Quay | 12/4/0 | 8/8/0 |
| Total | 59/26/11 | 49/37/10 |

Eight starts per opponent are exploratory. The Aurora improvement was two losses converted to draws in aggregate. The three held-out opponents all regressed. Training on Quay alone leaves little signal when the pilot already wins almost every game. A next experiment should train against stronger Factory opponents with a separate new validation roster and compare each mean to zero before deployment.

## SurgeTrap

The original residual changed too many matchups. The second study starts from frozen Polar and activates only on a hostile triangular trap plus a compatible small round within 30 observed ticks. The Auto Trapper signature is radius 12 plus 10. Gunner Trapper uses 15 plus 7. These are rounded Spread Shot camera units. There is no opponent label, timing flag, policy identifier or server state passed to the controller.

The Auto head matches observed hazards across successive frames, predicts collision costs for nine movement choices and estimates how much of the line to the opponent is blocked. It commits to a passing side with hysteresis, increases lateral travel behind cover and retains Polar's firing commands. It stops correcting after 38 ticks without body contact. The selected head wants about 457 camera pixels of separation. Its longer matches matter when interpreting the result.

### Matched results

[Auto evidence and frozen parameters](auto0.json) cover 960 cross-entropy search games, 240 selection games and 768 evaluation games. The complete Auto branch used 1,968 games and 931,554 ticks. All evaluations used 1,500-tick limits. Scores count half a point per draw. The intervals resample paired starts within each mode, retaining both seats.

| Auto Trapper opponents | Polar W/L/D | SurgeTrap W/L/D | Difference in percentage points, 95% paired bootstrap |
|---|---|---|---|
| First wave | 51/76/1 | 106/11/11 | +46.88 [38.28, 55.47] |
| Two held-out variants | 179/73/4 | 242/8/6 | +25.00 [19.73, 30.86] |
| All | 230/149/5 | 348/19/17 | +32.29 [26.95, 37.63] |

The selected Auto head used 201,967 evaluation ticks versus Polar's 137,712. It timed out 17 times versus four. The two variants are the Wild Fast opening and a first-wave derivative with modified orbit, spacing, turn, lead and vertical preference. They share controller code with the training opponents. In the subset combining these variants with previously unused open, physics and uneven modes, Polar scored 68.5/96 and SurgeTrap scored 94.5/96. Neither this study nor the first Surge pilot used any sealed evaluation.

The [first Gunner movement head](gunner0.json) lost 1.56 percentage points across 384 matched pairs. Keep that head disabled. It used 1,648 games and 483,747 ticks. In the compact arrays the columns are Polar result, candidate result, Polar ticks, candidate ticks, active observations and changed observations. Reconstruct starts from summary row index j, seed + 500*j + start index, then seats 0 and 1.

### Reproduction

Run from rikhil. The two search stages sample diagonal Gaussian perturbations around the top quarter of the previous generation, retaining one elite and the exact control. All candidates see the same fresh layouts per generation. Fitness combines terminal result, HP margin and a small time adjustment. Training uses a 1,100-tick limit and mixes center and latency with the first-wave and Rush policies. Selection tests the mean generation winner and up to four distinct recent winners on 20 new starts. Verification evaluates the strongest challenger even when selection favors the pilot. The final report states whether selection preferred the challenger.

```sh
node season7/surge/evolve.js Auto 0 10 12 4
node season7/surge/verify.js select Auto 0 20
node season7/surge/verify.js verify Auto 0 8
node season7/surge/report.js Auto 0
node season7/surge/evolve.js Gunner 0 8 10 4
node season7/surge/verify.js select Gunner 0 20
node season7/surge/verify.js verify Gunner 0 8
node season7/surge/report.js Gunner 0
node season7/surge/audit.js
node --test test/surge.test.js
```

Use createSurgeTrap(config, side, base) from breach.js. Pass the config field in auto0.json, the public arena side and a fresh frozen Polar agent. The name surgeTrap is reserved for the wrapper. The pre-existing Breach striker model is unrelated.

For a larger matched comparison, run each shard index 0 through 7 once, then merge after collecting the eight runs/s7/surge-scale-polar-*.json files. Each shard is one process. The full command set runs 6,144 games. Use a unique output label in place of polar for a different frozen Spread Shot pilot. The scale batch spans 0 through 3. Reusing a batch across pilots gives matched layouts. Batch 3 is for smoke tests.

```sh
node season7/surge/scale.js Auto 0 64 models/polar.json polar 0 8
node season7/surge/scale.js Auto 0 64 models/polar.json polar merge 8
```

The [negative gate check](gate.json) ran both seats on center and burst against 41 other first-wave classes. There were zero false activations in 164 games and 62,703 ticks. This checks the detector on a bounded sample.

## Gunner Trapper follow-up

[Pursuit](gunner1.json) co-optimized chase, lateral weave and staggered barrel timing on sampled, half, burst and uneven channels. The cross-entropy search included a second enemy with perturbed drive, gap and turn. The diagnostic holds Polar fixed on full-rate observations. The new head scored 336/384 vs 290.5 for Polar, a gain of 11.85 percentage points [8.59, 15.10]. It gave up eight wins across 48 short-channel games. Its complete budget was 2,856 games and 956,341 ticks.

The next experiment decoupled movement and timing. An exploratory 256-game screen (95,754 ticks) favored keeping the pilot's movement. The timing search then ranked seven aim variants and the exact control on 80 games each. The selected variant uses the existing Drift lag filter to match friendly muzzle releases with prior commands. After observing at least two gaps in delivered frames, it ranks the six staggered groups by estimated command delay. At steady half rate it estimates delay from the observed cycle offset. It keeps the last body estimate for up to 120 ticks, caps extrapolation of the hidden motion at 15 ticks before adding shot lead, and preserves every movement and firing decision.

```sh
node season7/surge/evolve.js Gunner 1 12 12 6 pursuit
node season7/surge/verify.js select Gunner 1 30
node season7/surge/verify.js verify Gunner 1 8
node season7/surge/report.js Gunner 1
node season7/surge/timing-search.js
node season7/surge/verify.js verify Gunner 2 12
node season7/surge/report.js Gunner 2
```

For the Gunner follow-ups, fresh seeds and the two opponent variants were withheld for each verification. The variants had been evaluated in earlier studies, so these are repeated development comparisons. The 'novel' report field always denotes the same open, physics and uneven subset. Uneven was part of the later search.

### Recommended pair

[Rhythm](gunner2.json) scored 528 wins, 47 losses and one draw against Polar's 436 wins, 139 losses and one draw on 576 matched games each. The paired advantage was 15.97 percentage points [13.02, 18.92]. Against the two variants it gained 11.98 points [8.59, 15.36]. It gained 28 game points on burst, 44 on uneven and 26 on half, but dropped six on sampled. Center, open, physics and short were unchanged in aggregate. The 640-game timing screen used a standalone prototype. The production implementation reproduced exact outcomes, ticks and HP on 40 sampled screen games and ran the full independent verification. Total screen and verification cost was 1,792 games and 561,972 ticks.

The recommended dispatch pairs the two winning heads on the same frozen pilot. The two individual reports used different seed sets. Tests verify the combined dispatch matches each single head on representative games.

```js
const surgeTrap = {
  ...read('season7/surge/auto0.json').config,
  ...read('season7/surge/gunner2.json').config
}
const act = createSurgeTrap(surgeTrap, side, createAgent(polar, side))
```

To run the larger comparison for Gunner, replace Auto with Gunner in the scale recipe, use a distinct label, and append season7/surge/gunner2.json as the final argument on all shards and the merge.
