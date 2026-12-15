# Sounder

**Keep Vortex as the default.** Sounder showed a small exploratory gain in ordinary games, but neither of the initially hidden comparisons confirmed it.

This experiment asks whether the first visible Factory escorts can reveal the bearing of an off-screen body. Sounder changes only the opening before first body sighting on regular two-tick camera feeds. It uses the published Vortex with the equipped speed-five build. The ordinary pilot processes every delivered observation.

## Why select unseen openings?

The first survey found that long-mode starts are usually already in view. In 96 games on sampled and far, only 12 first frames hid the body. Eleven games showed an escort before the body. Seven of those ended in losses. In the 384-game initially hidden training set Vortex earned 22 of 96 points against Osprey, 22 against Pincer, 35 against Formation and 96 against Quay. The scout subset is an intentionally difficult slice. Its scores do not describe normal field play.

For the hidden panels, the runner enumerates starts and checks both initial cameras before applying any controls. It admits a pair only when neither candidate seat sees a square Factory body. This filter uses no match outcomes. The controller never learns the filter, opponent, server state, job seed, seat or transport parameters. The ordinary panel includes every start. Initial camera checks are excluded from game counts.

## Model

A delivered red circular escort with radius 17 must have a consistent speed below 14 pixels per tick over three frames. A radius-nine red circle must also be present. The gate requires a consistent two-tick cadence and release offset of two or four. A body, other red polygon, round opponent or broken cadence permanently retires the intervention. Loss of evidence returns the unmodified pilot command.

The regression predicts the displacement from the escort centroid to the first observed body position. Targets come only from a future visible camera within 64 ticks, during training. Each engagement has total weight one. Twenty quantized predictors include escort location, velocity, density, own movement, arena position and wall clearance. The regression reflects vertical coordinates into the upper or lower half-plane of the current group. Two ridge regressions share a feature matrix. Leave-one-opponent-out validation chooses the penalty minimizing mean absolute angle error, with each engagement weighted equally.

Across 346 eligible engagements the fitted estimate had 10.10 degrees of error, compared with 15.37 at the current centroid and 21.77 extrapolating it for 14 ticks. These are development estimates, using quantized features for all three. Forecasting accuracy alone does not show that the action improves results.

## Controls

Vortex uses the ordinary agent factory. Escort aims at the extrapolated group. Sounder aims using the learned bearing. Rush changes movement alone toward that bearing. Close combines both changes and Retreat aims at the predicted body while backing away. Aim choices use the existing Drift clock to account for which spread pair will be released. The selected challenger maximizes match points on new starts against the four training pilots. Ties favor the earlier listed challenger. Held-out games never alter its weights or settings.

## Development and independent tests

The 960 development games used ten initially hidden starts per training pilot and condition in both seats. Sounder scored 80 wins, 79 losses and one draw, for 50.31% against Vortex's 46.25%. Escort reached 50.00%, Rush 48.13%, Close 48.44% and Retreat 45.63%. The half-point advantage over Escort motivated a fresh comparison. These results influenced selection.

The held-out hidden panel compares the frozen Sounder (called Selected in the output), Escort and Vortex against School, Kitehawk and Citadel. There are 24 layouts per condition and opponent in both seats. The fresh panel uses two other specialists and two new mutations of the Wild Factory pilot, 12 hidden starts per condition in both seats. The ordinary panel uses all 40 starts per cell, in both seats, against the same three controllers as the hidden panel. The negative panel uses twelve other classes in both seats with three starts per condition. Each panel has distinct seeds. The two conditions throughout are sampled and far.

All games use the exact exported Vortex with a 1,500-tick limit. Match points give draws half credit. Intervals are the 2.5th and 97.5th percentiles of 4,000 paired bootstrap resamples of layouts within delivery mode. The two seats stay together. Results describe these specific simulator rosters. Several controllers share ancestry. Stored match columns are result, ticks, candidate HP, rival HP, eligible decisions and changed decisions. The initial visibility filter is available in panel.js. Run the report command to rebuild its schedules and verify the saved records.

## Reproduction

Use a single worker in the rikhil directory with the simulator dependencies built.

```sh
node --single-threaded --single-threaded-gc season7/sounder/survey.js
node --single-threaded --single-threaded-gc season7/sounder/collect.js
node --single-threaded --single-threaded-gc season7/sounder/fit.js
node --single-threaded --single-threaded-gc season7/sounder/run.js selection hidden fresh ordinary repeat negative
node --single-threaded --single-threaded-gc season7/sounder/centroid.js run
node --single-threaded --single-threaded-gc season7/sounder/cost.js
node --single-threaded --single-threaded-gc season7/sounder/run.js report
node --single-threaded season7/sounder/pooled.js
node --test test/sounder.test.js
```

Construct a fresh instance per game with createSounder(model, side, createAgent(vortex, side)) from signal.js. Here model is season7/sounder/model.json and vortex is models/vortex.json. Neither the shared registry nor the exported Vortex is modified.

## Independent results

| Panel | Cases per controller | Vortex | Sounder | Difference in points and paired 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Initially hidden | 288 | 34.72% | 34.03% | −0.69 [−6.94, +5.21] |
| Fresh pilots, initially hidden | 192 | 67.19% | 66.41% | −0.78 [−6.25, +4.69] |
| Ordinary starts | 480 | 64.17% | 66.25% | +2.08 [−0.21, +4.58] |
| Ordinary repeat | 720 | 63.75% | 64.72% | +0.97 [−0.63, +2.64] |

On the hidden panel, Sounder traded 35 wins for losses while converting 33 losses to wins. Against School alone both scored 25 of 96, and against Kitehawk Sounder scored 32 versus 31. Citadel gave Sounder 41 versus 44. The learned estimate missed an important distinction between locating the body and choosing a useful aim point during approach. Aiming at approaching escorts may influence the subsequent fight independently of the body estimate. That mechanism remains unverified.

The moving Escort control scored 35.42% on the hidden panel. While that panel was running we added a second exploratory control, Centroid, that points at the current escort group with zero learned residual. It replayed the same 288 starts and attained 37.85%. The difference from Vortex was +3.13 points [−2.78, +9.38]. This control was added after the weight freeze and did not influence selection. Its output includes a hash of the original matched rows. Use the centroid.js report command to inspect comparisons with Centroid as the reference.

Against twelve other classes the gate stayed inactive in every one of 144 cases. Outcomes, durations and both health values matched Vortex exactly. This covers specific simulated rivals and does not guarantee zero false activations elsewhere.

The ordinary panel changed commands in 76 games. It reversed 19 losses and gave up nine wins. Eight of the ten extra points came from Citadel. Since this conflicted with the initially hidden result, we added a second, independent ordinary panel of 60 starts per opponent and condition without changing the model.

The repeat gained seven points, with 110 changes in 720 cases. Both ordinary estimates favored Sounder, though both intervals included zero. In a post-hoc summary of the two ordinary panels, Sounder scored 783 wins, 415 losses and two draws versus Vortex at 766, 432 and two. The gain was 1.42 percentage points [0.04, 2.79] over 1,200 matched cases. The initially hidden panels together gave −0.73 points [−4.90, +3.44] across 480 matched cases. The pooled intervals stratify by panel and mode. They do not adjust for adding the repeat after seeing the first result or for multiple comparisons. The apparent difference between cohorts could be sampling noise. The held-out specialists share ancestry, and field transfer has not been established.

The study accounts for 5,664 completed simulated games and 1,782,751 ticks excluding timing replays and spawn checks. On 4,060 identical delivered observations from 24 initially hidden baseline games, median CPU microseconds per frame were 53.7 for Vortex, 57.7 for Escort, 55.5 for Centroid and 56.6 for Sounder. The 95th percentile wall times were 92.6, 105.8, 96.2 and 98.2 microseconds respectively. The replay discards one warm-up round, rotates controller order and measures seven rounds excluding construction.
