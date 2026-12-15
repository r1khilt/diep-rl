# Solent

Can an early commitment around a Factory formation improve Vortex on two-tick camera feeds? The exploratory Petrel outside panel split four sampled Factory games, including two losses on the same start. The broader Luff field gives the speed-five Rapid5 and Quick controls 25 points each from 32 two-tick games against School. That tied their lowest eligible score outside the separately studied mirror and Hunter family. Those controls differ from Vortex. The small Petrel panel alone cannot rank matchups reliably.

## Approach

This is a single-decision contextual bandit with observed returns for all four options. Each option runs the same Vortex pilot once per delivered frame, preserving aim and firing. The baseline keeps its steering. The other options press directly or approach from one of two sides. A short planner enumerates 64 ordered pairs of acceleration directions under drag. It projects the escort positions, charges for getting too close to them or to a wall and minimizes distance to a moving approach point. Every eight source ticks it replans before reaching the second segment. The commitment ends after 124 ticks or on closing within 105 camera pixels.

The Bastion observer requires a square body and a visible escort. The gate waits for a two-tick cadence, tick 18 or later, a visible body within 820 pixels and a calibrated release offset of two or four ticks. Any break in cadence retires the controller. Its 21 quantized features describe relative motion, escort density and flow, wall location, steering, observed health, timing and orientation. It receives no matchup label, seed, server state or transport configuration.

Training uses Osprey, Pincer, Formation and Quay. Every arm sees the same start and seat and the runner verifies identical context up to the decision. A training target subtracts the pilot's return on that start from the candidate return. Return is half the signed result plus 0.075 times the final health difference divided by 178. Three forests of 48 randomized depth-four regression trees use reflected examples with the left and right labels exchanged. Leaves shrink toward zero. The selection step leaves one opponent out at a time and chooses an abstention margin by total match points, favoring the higher margin on ties. Fixed is the highest scoring nonbaseline option across the training set. The evaluation compares both with the original Vortex using the stock factory.

## Reproduction

Run from rikhil with the simulation dependencies built. These commands regenerate the records and model under season7/solent. The original run collected six starts per cell then extended to sixteen before fitting. The single command below collects all sixteen in the same order.

```sh
node --single-threaded --single-threaded-gc season7/solent/game.js
node --single-threaded --single-threaded-gc season7/solent/fit.js
node --single-threaded --single-threaded-gc season7/solent/evaluate.js main guard negative diagnostic cost
node season7/solent/evaluate.js report
node --test test/solent.test.js
```

For standalone use call createSolent(model, side, createAgent(vortex, side)) from index.js with model.json and the published models/vortex.json. Make a fresh controller for each match. The saved main rows contain result, ticks, candidate health, opposing health, option, changed commands and whether a decision occurred. Option codes are 0 for unchanged, 1 for direct pursuit and 2 or 3 for the two flanks. All matches cap at 1,500 ticks. A draw earns half a point. The 4,000 paired bootstrap resamples keep seats together and stratify by delivery condition, with opponents pooled inside each condition.

## Findings

**Keep Vortex.** The frozen selector avoided almost all commitments. The unchecked planner lost ground. An exploratory lower threshold gave an uncertain gain on a distinct panel.

Across 2,048 training games, 130 of 512 starting seats produced different results across options. Picking the best option after seeing outcomes would have earned 474 points. Vortex earned 421, direct pursuit 418.5 and the two flanks 405 and 412. Every cross-validated threshold did worse than unchanged steering. The best of the tested thresholds (0.10) lost four points on 512 cases. We kept this setting for independent testing to measure actual activation.

The main comparison used 16 new starts per opponent and feed, both seats. Across School, Kitehawk and Citadel, Vortex earned 96, 103 and 114.5 points respectively from 128 games each. School and Kitehawk share controller ancestry, so the roster should not be treated as three independent families. Far and sampled gave Vortex 67 and 64.5 points from 96 each. It earned 91 each on half and near. This suggests a follow-up on the long approach before first contact. Solent only starts planning when the body is visible.

| Panel | Controller | Wins / losses / draws | Score | Difference vs paired Vortex, percentage points (95% interval) |
| --- | --- | --- | --- | --- |
| Main | Vortex | 313 / 70 / 1 | 81.64% | Reference |
| Main | Solent | 313 / 70 / 1 | 81.64% | 0.00 [0.00, 0.00] |
| Main | Fixed pursuit | 298 / 86 / 0 | 77.60% | −4.04 [−7.68, −0.39] |
| Diagnostic | Vortex | 148 / 43 / 1 | 77.34% | Reference |
| Diagnostic | Open | 151 / 41 / 0 | 78.65% | +1.30 [−2.34, +5.21] |

Solent evaluated every main opening but made only seven movement changes in a single game. The zero-width paired interval is a consequence of identical observed results. It cannot establish equivalence on new starts. After observing the low activation rate we added a separate diagnostic with eight fresh starts in each cell. Open uses the same forests with margin zero. It kept the pilot 91 times, pursued directly 70 times and flanked 26 and five times. Seven losses became wins, four wins became losses and one draw became a loss.

On 36 Factory cases with full-rate or burst delivery and 24 two-tick cases against Annihilator, Streamliner and Skimmer, Solent never activated and all outcomes, health values and durations matched Vortex. This brings the study to 3,704 scored games, excluding timing. On 1,409 identical delivered frames from 12 Vortex games, median CPU cost in microseconds per frame was 48.6 for Vortex, 50.0 for Solent, 53.6 for Open and 51.9 for Fixed. The replay rotated controller order, excluded initialization and discarded one warm-up round before seven measured rounds.
