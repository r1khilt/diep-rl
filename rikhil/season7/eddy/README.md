# Eddy

Eddy investigates whether a Spread Shot pilot can predict the visible Factory controller and still cover its escort. The prior is Variable. The three development pilots are School, Kitehawk and League-Quay from the cycle 1 training roster. The only other population inputs are Champion-Quay, Class-Quay and Generalist-Quay from that same roster. The broader panel adds Osprey, Pincer and three independently mutated Factory pilots. All eleven opponents have distinct model hashes.

## Controller

Bastion's visual tracker requires both a square body and a circular escort unit. It rejects a round enemy body. Drift estimates the outgoing group from delivered frames. The learned part predicts controller displacement along each axis over a short horizon. For 144 games the existing pilot recorded 92,890 correlated axis labels from pairs of visible positions at most 40 ticks apart. A 24-coefficient ridge regression with penalty 50 uses body motion, position near walls, escort centroid and drift, plus Variable's current movement command and our velocity. Supervision uses later observations only during fitting. This is an observational prediction of response, with no causal guarantee for alternative actions.

The first screen tried replacing Variable's aim, then crossing the escort or pushing straight ahead. In 144 games per arm Variable won 99. Constant velocity won 60, learned prediction 63, predicted body plus escort coverage 72, prediction beyond 400 pixels 69, cutting around the escort 82, direct dash 99 and combined steering and coverage 67. There were no draws.

The second screen kept the pilot's main trajectory. Let the current aim be A and the estimated fan half-angle be B. If the ray at A+B aligns with the predicted body, moving aim to A+2B keeps A+B and moves the spare ray from A−B to A+3B. The other direction is symmetric. The candidate changes aim only when the projected escort overlap improves sufficiently. Incorrect phase estimation or delivery delay can defeat this geometry. No simulator state, labels or future observations enter the deployed wrapper.

| Second screen, 180 games per arm | W/D/L |
| --- | --- |
| Variable | 132/1/47 |
| Mirror | 133/1/46 |
| Wider tolerance | 128/1/51 |
| Prefer empty space | 121/0/59 |
| Mirror with constant velocity | 130/1/49 |
| Rush beyond 420 pixels | 130/0/50 |
| Rush inside 275 pixels | 133/1/46 |

Mirror tied the short rush. It was frozen as local.json to test the escort hypothesis on independent starts. Both seats appear in development and evaluation. Seat summaries measure asymmetry. Neither seat is held out entirely. The fixed panel uses 14 modes. The transfer panel changes all eight opponents and uses the eight modes omitted from development. The other-class check spans 47 classes in two modes. Intervals resample starts within each opponent and mode, keeping both seats together and scoring draws as half.

## Reproduce

Run sequentially from rikhil. The training and study scripts rewrite their own packets. The verification script reads the frozen local.json. Compare that file with the Mirror entry in secondary.json after retraining. The audit reconstructs schedules, arm definitions, outcomes and timing medians. The default replay checks four scheduled games per arm per stage, including both seats. Append `--full` to replay.js for every row.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test test/eddy.test.js
for stage in train trials secondary verify cost audit replay; do
  node --single-threaded-gc --v8-pool-size=1 "season7/eddy/$stage.js" || exit 1
done
```

## Results

Keep Variable unchanged. Eddy lost six wins against the original three pilots. The two additional transfer wins both came from the first seat. The transfer interval includes a loss.

| Panel | Variable W/D/L | Eddy W/D/L | Score difference in percentage points |
| --- | --- | --- | --- |
| Fixed | 368/0/136 | 362/0/142 | −1.19 [−2.38, 0.00] |
| School | 96/0/72 | 92/0/76 | −2.38 |
| Kitehawk | 113/0/55 | 111/0/57 | −1.19 |
| League-Quay | 159/0/9 | 159/0/9 | 0 |
| Transfer | 324/0/60 | 326/0/58 | +0.52 [−0.26, +1.30] |
| Other classes | 171/2/15 | 171/2/15 | 0 |

On fixed starts Eddy changed controls in 191 of 504 games. Seat deltas were −1.59 and −0.79 points. The eight held-out modes alone gave −1.04 points. Transfer interventions affected 106 of 384 games. Class-Quay and two mutated pilots gained one win apiece while Pincer lost one. None of the 188 off-class games had an intervention. The change count belongs to the outermost pilot, so the audit compares outcomes, ticks and terminal health when Eddy is silent.

The experiments used 4,708 games and 1,028,294 ticks in 321.149 summed worker seconds. Timings exclude replay and model fitting. On 11,861 paired frames the controller median across seven measured passes after two warmups was 35.85 microseconds per frame against 32.23 for Variable. Alternate execution order reduces order effects. The archive excludes replay games from its totals.

Full replay reproduced all 4,708 archived rows exactly, including terminal health, duration and intervention count. All eight unit tests passed.
