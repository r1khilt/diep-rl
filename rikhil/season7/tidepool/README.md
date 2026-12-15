# Tidepool

This study asks when to accept a Reef correction on top of Variable. Only delivered observations and the controller's own commands enter the timing estimator. It does not know the delivery profile, seed, arena layout, opponent identity, wall clock or server state. As in Reef, the arena side is used solely to bound the predicted target position. True HP is sampled by the match harness to end and score a game.

## Mechanism

Reef runs as a shadow controller. On the same frame its inner Variable call provides the unchanged alternative. Tidepool can accept or reject each proposal. The estimator remembers only the executed command. Repeated frames do not advance its history.

The estimator measures visible muzzle releases using the Phase pair detector. For each candidate lag from one to twelve source ticks it retrieves the command held that many ticks ago, reconstructs the aim point in camera grid coordinates and compares the observed release bearing to its predicted direction. It accumulates exp(−120 × (1 − cos(error))) and subtracts the mean across lags so that constant aim supplies little evidence. An analogous movement curve compares own displacement acceleration to prior movement commands. A third feature counts source tick gaps with the tail pooled at nine. First motion time is logged for diagnostics and excluded from scoring.

Training plays both Variable and unconditional burst Reef on the same starts and seats across six timing batches. Paired terminal points determine which training batch benefits most. For each batch we fit a smoothed frequency table of camera gaps and mean centered agreement curves, using only the Variable trajectories at their last sampled proposal. Calibration compares four folds grouped by start. Within each fold the templates exclude those starts. The favorable batch is fixed from the entire training set, so these are tuning scores. A grid search minimizes binary log loss for distinguishing that batch on observation prefixes. The runtime compares the chosen signature against the remaining five via log odds. A minimum of eight observed intervals and log odds of at least −0.85 are required. This is a heuristic score, not a guarantee of a positive treatment effect.

## Development

Each of the six training batches contains 96 cases across the original and three mutations. Reef earned +24 paired points on burst, −25 on reduced, +3 on heavy, +6 on jitter, +6 on uneven and zero on loss. A separate development panel compared three fits using the original and three new mutations. All fits assigned zero weight to acceleration. The combined fit selected gap weight 0.85 and muzzle weight 0.3. The single-source fits used the corresponding individual weights.

| Wins per 48 cases | Variable | Reef | Combined | Gaps only | Muzzle only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Burst | 28 | 34 | 31 | 29 | 32 |
| Reduced | 29 | 20 | 29 | 28 | 29 |
| Heavy | 24 | 23 | 28 | 29 | 22 |
| Fast input | 27 | 31 | 26 | 29 | 28 |
| Slow input | 27 | 4 | 9 | 6 | 27 |

Fast and slow input use the same observation transport distribution as burst with nominal input delay changed from two ticks to zero or five. Each mode has its own starts. The paired controls within a mode always share starts. The gap classifier failed under this change, even with the best combined fit. We chose the muzzle-only gate before independent checks. In dev files the Tidepool field denotes the combined fit and Actions denotes muzzle only. In check files Tidepool denotes the selected muzzle-only gate. The original Reef camera gap trigger is upstream of every gate.

## Reproduce

From rikhil/ run sequentially

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/tidepool.test.js
for step in collect fit run check support transfer report; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/tidepool/$step.js
done
```

The train files store [Variable, Reef] records with prefix samples. Each sample stores tick, interval count, first motion, release count, nine gap counts, twelve muzzle sums and twelve movement sums. Other raw files end in -rows.json. Consecutive rows are opposite seats of one start. All schedules, transport configurations and mutation seeds are in the scripts. report.js verifies pairing and totals physical simulations, excluding unit tests. The four-thousand-replicate bootstrap resamples starts within profiles and keeps both seats together. Points give draws half credit.

## Independent checks and revisions

The first check froze the muzzle-only classifier. Its 384 burst cases used seven new mutations and the original. The next 480 games per arm covered jitter, uneven, loss, longBurst, heavy and reduced. An additional 480 covered fastIn, slowIn, soft, hard, split and offsetLoss. Each of these two panels had its own five new mutations. These simulations exposed a failure to preserve burst performance. The classifier changed at least one action in 341 burst cases but toggling late in the game did not preserve the same trajectories as Reef.

A second gate used observed gaps with specific support in the training sample. A six-tick gap and a four- or five-tick gap had to occur. None of the observed heavy or reduced profiles passed this pair in the training sample. To handle a slow input channel with identical downlink characteristics, a veto checks the mean agreement at lags 6–8 minus the mean at 10–12. Twelve combinations of minimum release count and margin were screened on the original training prefixes. We chose the strictest margin and release requirement that covered at least 65 burst games and no heavy or reduced games. Six visible releases and a 0.25 margin qualified 67 cases. This counted any logged eligible prefix of the unmodified pilot, not actual acceptances under the new policy. support.js then repeated all three checks on disjoint starts and new mutations. It used the same profiles with 420 games in each stress panel per arm.

The third gate allows an earlier decision. All proposals require a four- or five-tick gap. If a six-tick gap has yet to occur, there must be a five-tick gap and the count of gaps longer than six must not exceed the count of five-tick gaps. The timing veto remains but only requires three releases and a positive margin exceeding 0.04. These choices aim to maintain more of Reef's early decisions. They were set before transfer.js evaluated both pilots. The files early.json, support.json and model.json contain separate candidates. The support file nests its configuration under model. Pass the chosen configuration as createTidepool({model: configuration}, side, base) with a fresh base pilot for each game. Passing an empty options object keeps the base and passing {force:true} accepts every Reef proposal.

Each transfer burst schedule uses the original and seven new mutations, 24 starts per opponent in both seats. The shift schedule has eight profiles and four new mutations with six starts per cell and both seats. Six off-target classes play two starts each in both seats under burst. The Rapid5 and Variable panels use different seeds and opponents, so compare each to its own control. Rapid5 is sourced directly from sundial/speed.js. No model was retrained on Rapid5.

### First two independent panels

| Gate and panel | Variable W/L/D | Reef W/L/D | Gate W/L/D | Gate difference in percentage points |
| --- | --- | --- | --- | ---: |
| Muzzle, burst | 243/136/5 | 266/116/2 | 240/141/3 | −1.04 |
| Muzzle, six other modes | 434/46/0 | 428/51/1 | 440/40/0 | +1.25 |
| Muzzle, six shifts | 358/121/1 | 302/178/0 | 367/112/1 | +1.88 |
| Strict, burst | 291/91/2 | 325/58/1 | 301/82/1 | +2.47 |
| Strict, six other modes | 363/56/1 | 354/65/1 | 363/56/1 | 0.00 |
| Strict, six shifts | 359/60/1 | 301/116/3 | 353/66/1 | −1.43 |

In the first six-shift panel the largest problems were slowIn and hard. Reef won 15 and 12 of 80 respectively versus 48 and 44 for Variable. The muzzle gate won 46 and 45. Across the whole panel the gated advantage over unguarded Reef was 13.65 percentage points. All comparisons are simulator results. Changing profile composition, policy or start distribution changes the effect.

### Early gate transfer

The latest experimental candidate is **early.json**. It recovered most of the paired Reef burst advantage on Variable and reduced harm during timing shifts. The earlier ten-point Reef result did not recur on these starts, even with unguarded Reef. Independent evidence remains insufficient for default deployment.

| Pilot and panel | Base W/L/D | Reef W/L/D | Early W/L/D | Games changed | Early minus base, percentage points [95% interval] |
| --- | --- | --- | --- | ---: | --- |
| Variable burst | 273/109/2 | 295/89/0 | 291/93/0 | 364 | +4.43 [0.00, +8.98] |
| Variable shifts | 319/64/1 | 255/128/1 | 316/67/1 | 197 | −0.78 [−3.39, +1.56] |
| Rapid5 burst | 278/98/8 | 290/82/12 | 287/86/11 | 318 | +2.73 [−1.56, +7.29] |
| Rapid5 shifts | 305/76/3 | 282/99/3 | 309/70/5 | 155 | +1.30 [−1.43, +4.04] |

Relative to accepting every Reef proposal, the shift advantage was +15.89 points [12.24, 19.66] on Variable and +7.29 [3.78, 10.94] on Rapid5. Both pilots avoided every reduced-delay override. Heavy delivery cost one Rapid5 win. Hard delivery remained a weakness with four lost wins on Variable and two on Rapid5 relative to base. The Rapid5 burst gain was concentrated in seat one (+5.73 points versus −0.26 in seat zero). The off-target checks produced zero changes in 24 cases per pilot. All arms scored 21/3/0 with Variable and 22/2/0 with Rapid5. These small samples do not establish universal specificity.

Across the full study, the saved rows account for **14,808 simulations and 5,420,018 ticks**. Eight tests cover controls, timing, duplicate frames and the gate decisions. No live game performance is inferred.
