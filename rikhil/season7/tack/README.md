# Tack

The steering layer on Rapid5 can turn long stalemates into decisive games against Penta Shot. The opening survey on 168 paired cases found Rapid5 at 140 wins, 27 losses and one draw. The underlying Five build finished 123/11/34. Reverting the steering permanently would give up a substantial fraction of wins. Tack tests a timed response gated by camera geometry.

## Design

Rapid5 is imported from sundial/speed.js. Removing its Trim layer yields the exact same-build gear(Variable,5), asserted at startup. Both pilots and Tack equip Spread Shot with stats [0,7,7,7,5,4,3,0]. Each frame advances the base once. The Trim controller consumes that base command and returns normal Rapid5 steering. Tack waits until tick 72 and retains that command unless the launch pattern is recognized and the camera has delivered an unbroken sequence of one-tick intervals. A missed interval disables this correction for the remainder of the game. The simulator never supplies condition, class labels, seed or audit data to the controller. Only the match harness checks true health to score each game.

Relative to a visible red body of radius 34, the detector considers pairs of radius-14 red circles within 100 pixels. It checks both the chord between them and the radial distance of the chord midpoint. Distinct compact and wide pairs must occur within 24 source ticks in the directed candidate. The tighter pair has a chord of 45–59 and midpoint radius 60–72. The wide pair has a chord of 72–88 and midpoint radius 31–50. Radial imbalance above 14 invalidates the pair. In the first version the geometry ignored heading. A Booster fired similar pairs behind itself and tripped the gate once in 198 negative cases. The directed version further requires each pair's midpoint direction to have a cosine above 0.45 with the vector back toward the player. It also removes the development detector's very high repeated-pair fallback. This is an estimate of launch direction from a single frame.

## Training

The detector grid used trajectory snippets from the survey plus 96 negative games across 12 classes, with at most 100 nearby projectile frames per game. A single-width candidate confused Triple Shot and Tri-Angle. The two-width gate covered 120 of the 168 positive cases, with 116 by tick 72 and no hits on the development negatives. The correction only targets regular delivery, where recognition is easier.

Ten screened settings across four regular modes tested steering delays, lateral motion, spacing and pulses. Three alternatives advanced to 120 new cases across all five regular modes. The screen favored an inside approach (43/3/2 versus Rapid5 at 33/14/1). That advantage did not replicate. In selection Rapid5 scored 108/10/2, Five 64/0/56, Inside 107/10/3, Orbit 99/0/21 and Step 105/4/11. Orbit survived but stalled too often. On the same selection starts, six transitions at tick 850 compared two starting options with three ways to close. Outside orbit followed by Drive won on points at 111/2/7. Both options use the existing Trim risk model and preserve the unsteered pilot's aim. All timing choices are based on delivered ticks.

## Independent evaluation

All panels use both seats per start and a 1,500-tick cap. Draws earn half a point. The 95% paired intervals resample starts 4,000 times within timing profiles, keeping the seats together. Interpret subgroup results as descriptive comparisons. Each confirmation uses all 14 Polar modes. The five regular modes are center, arena, open, physics and clean.

The initial confirmation used the original opponent and five fresh mutations, four starts per profile and opponent. Tack scored 636/26/10 versus Rapid5 at 635/31/6 and Five at 581/6/85. The point difference was +0.45 percentage points [−1.19, +2.01] against Rapid5 and +2.60 [+0.74, +4.39] against Five. In the five targeted profiles it changed 239 of 240 games and scored 217/14/9 against Rapid5's 216/19/5. Those games averaged 24.32 seconds versus 14.40 for Rapid5. The extra survival came with substantially longer matches.

The original hard-negative panel compared 11 classes, each with an original and two mutations across center, arena and clean. The Booster error changed 92 actions but preserved a win. Replaying the failure after adding direction restored Rapid5's exact commands. The directed negative check uses fresh mutations and oversamples Booster, Tri-Angle and Fighter. The second Penta Shot confirmation uses six new mutations without the original, three starts per profile and opponent. No shared registry or default pilot is modified.

## Reproduction

From rikhil/ run sequentially

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for step in survey calibrate train close verify directed report; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/tack/$step.js
done
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/tack.test.js
```

Use createPlayable(Rapid5, side, createAgent) from playable.js once per duel. Pass the regular agent factory and the Rapid5 export. The frozen directed.json is separate from the first-stage model.json and timed.json. Raw paired games are in survey.json, negatives.json and files ending in -rows.json. report.js totals physical simulations, including the repeated Step selection comparison and the Booster replay. Unit tests are excluded.

### Control validation

During the directed evaluation the first attempt at the Rapid5 control inherited the active route map as well as a keep flag. It consequently ran a duplicate Tack policy. The duplicated rows were checked for exact equality before being archived in the two -duplicates.json files. The corrected harness constructs a keep-only control and asserts zero overrides. We replayed the Rapid5 arm with the original seeds, seats and opponents, retaining the unchanged Tack and Five rows. All reported comparisons use the corrected control. The extra 780 duplicate simulations and one repeat of the Booster diagnostic are counted as work, never as independent evidence. A clean reproduction needs only the default directed.js invocation and does not generate duplicates. The initial verify.js control always had a keep-only configuration.

### Directed candidate results

Keep the frozen playable candidate experimental. The corrected comparison over 504 cases scored **480/19/5 for Tack, 476/27/1 for Rapid5 and 388/6/110 for Five**. Tack gained 1.19 percentage points [−0.79, +3.17] over Rapid5 and 7.84 [+5.46, +10.12] over Five. It removed eight losses versus Rapid5 at a cost of four additional draws and an increase in mean duel duration from 15.91 to 20.65 seconds.

It changed actions in all 180 regular cases and none of the other 324. Regular delivery gained 3.33 points [−1.94, +8.61]. Open and physics each lost two wins while center, arena and clean gained two, four and two. Overall seat differences were +0.60 and +1.79 points. The directed version had zero detections and zero command changes across 276 additional hard-negative cases. These are sampled simulator results. Uncertainty against Rapid5 still includes a regression.

The study ran 7,808 simulations and 4,096,425 ticks including the duplicate work above. Eight tests passed, including native control parity and the corrected Booster regression.
