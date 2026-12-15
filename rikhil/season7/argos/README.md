# Argos • full-rate Spread Shot trials

Argos wraps frozen Lumen. It checks for a visible enemy center projectile and two distinct fan widths, and disables changes after a gap in delivered ticks. The opening decision uses public observations only. Train on terminal wins, draws and losses at 1,500 ticks, worth 1, ½ and 0. The simulator supplies final HP solely for adjudication and auditing.

## Reproduce from rikhil/

```sh
for phase in train aim late; do
  node --single-threaded --single-threaded-gc season7/argos/run.js "$phase" || exit 1
done
node --single-threaded --single-threaded-gc season7/argos/fit.js
node --single-threaded --single-threaded-gc season7/argos/run.js test
node --single-threaded --single-threaded-gc season7/argos/run.js cost
node season7/argos/report.js
node --test --test-concurrency=1 test/argos.test.js
```

Original collection used a single Node process with default V8 flags. Run phases serially. To construct the controller use createArgos(equip(Lumen), side, createAgent) from index.js with the existing Lumen recipe and agent factory. No registry change needed.

## Training

Use 144 starts × both seats, seeds beginning at 1798900000, half standard, quarter arena and quarter open. Opponents are Vortex, Haven2 and training lines 15, 45, 01 and 06. The common opening is checked for exact equality across arms. Array records contain terminal result (−1/0/1), ticks, pilot HP, opponent HP, changed commands and option index. The opening context stores range, radial relative velocity, absolute transverse relative velocity, absolute vertical bearing component, shot count, confirmation tick, own HP fraction, nearby shot count and two pilot movement projections.

* train.json contains 2,592 games covering Lumen and eight range and flank controllers. Lumen scored 81.08%. The best fixed alternative scored 80.03%.
* aim.json adds 1,152 games. Four release-aligned leads use a constant velocity fraction, recursive least squares, a blend and a stationary intercept. Each delayed regression label comes from visible transverse displacement measured after the estimated flight horizon. The best variant, blended, scored 64.93%.
* late.json adds 232 games on the 116 baseline paths still live after 1,160 ticks, committing at tick 1,160 or 1,320. The first result in each row is copied from train.json. The endgame stump rejected both commits.
* fit.js greedily splits on paired point gain minus 0.6 times the root sum of squared point changes, requiring 18 examples per leaf and 0.9 additional points per split. Only mild movement options 7 and 8 survived, both conditional on confirmation after tick 33.5. This timing feature may proxy the start geometry.

## Fresh starts

120 starts from 1798950000 × both seats × four runs. test.json order is Lumen, Argos, opening only and endgame only. The endgame decision collapsed to pass, so the last two reproduce the first two in reverse order and supply no extra statistical evidence. Auriga, Echo, Class and Cover were held out as opponents. Vortex and Haven2 were seen in training. Overall 4,936 simulated games and 4,329,511 ticks excluding cost collection.

| Rival | Lumen W/L/D | Argos W/L/D | Change in score (pp) |
|---|---|---|---:|
| Auriga | 0/0/40 | 1/2/37 | −1.25 |
| Vortex | 0/0/40 | 2/4/34 | −2.50 |
| Haven2 | 7/5/28 | 7/7/26 | −2.50 |
| Echo | 38/0/2 | 38/0/2 | 0 |
| Class | 40/0/0 | 40/0/0 | 0 |
| Cover | 30/6/4 | 37/0/3 | +16.25 |
| All | 115/11/114 | 125/13/102 | +1.67 |

The score rose from 71.67% to 73.33%. A 4,000-resample paired bootstrap, grouped by start with both seats and stratified by condition, gives a 95% interval of −0.83 to +4.58 percentage points. Cover alone gained 5 to 30 points by that interval, exploratory across six rivals. Keep Lumen for general play. Every named top mirror regressed.

Six separate standard tapes from seed 1798990000 totalled 6,713 frames. Five alternating timed repetitions after warmup yielded median process CPU of 135.1 µs/frame for Lumen and 132.7 for Argos. This small difference is compatible with timing noise. Standard tapes mainly measure the pass path.
