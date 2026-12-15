# FanSelect · Penta Shot against Spread Shot

**Keep the fixed tactic.** The selected aim correction improved trajectory prediction but delivered zero score gain on independent starts against Squall. It missed both the [primary requirement](protocol.md) of +10 percentage points with a positive lower confidence bound and the stronger knockout objective.

| Frozen comparison, 1,500 ticks | Starts | Fixed W–L–D | Learned W–L–D | Score difference in percentage points, paired 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Squall, full rate | 48 | 3–18–75 | 3–18–75 | 0.00 [−6.25, +6.25] |
| Squall, stride two and two ticks of input delay | 24 | 10–38–0 | 9–39–0 | −2.08 [−12.50, +8.33] |
| Scripted mobile Spread Shot, full rate | 16 | 19–13–0 | 14–18–0 | −15.63 [−40.63, +12.50] |

Timing and transfer are exploratory. On the same first 24 Squall starts, slower commands and added delay for both players removed every timeout. The fixed player's score fell 23.96 points [−36.46, −10.42] and the learned player's score fell 21.88 [−31.25, −12.50]. This joint intervention cannot isolate delay from cadence. See `timing.json` for the matched subset and the primary seat breakdown. All six primary wins across the two policies came from seat zero.

The study ran 1,068 capped games plus 1,238 training prefixes or branches for a total of 1,211,950 simulated ticks. These are local simulator results. No live-game equivalence is assumed.

## What was trained

Both policies play the same level-45 Penta Shot with stats 5/7/7/7/7/0/0/0. Wild supplies movement and fallback aim. The observer estimates time since release from center shots and symmetric pairs near the player. One barrel is aligned with the predicted intercept as the three groups cycle, alternating the side on successive eight-tick cycles. The actor reads public camera frames only. The callback used for development receives camera features and elapsed time.

The option learner in `local.json` selects from alternating, left, right, chase, brake and two hook directions. Choices use 58 features and last at least 16 ticks. On 224 random starts, 169 reached a usable decision. At each such decision the collector replayed the complete prefix for all seven alternatives, checked both camera streams, commands, health and the decision vector for equality up to the fork, then compared 16 ticks of intervention and 32 ticks of common continuation. The external label is damage dealt minus damage taken, divided by 20 and clipped to ±3, plus the signed knockout result. Ridge regression fits the return difference from the mean of that state's seven choices. All four penalties lost to alternating on the development fold. The chosen penalty 640 scored −0.034 relative to alternating there and +0.074 after refitting on all training records.

The aim learner in `aim.json` keeps the fixed tactic. It adds a learned lateral correction using 75 inputs, including motion relative to the wall and velocity projected across the line of sight. Each eligible release is labeled **after** its game using the rival's later location where the modeled travel distance reaches its range. The target is a signed lateral offset in camera pixels, clipped at ±150. The applied correction is capped at ±120. This is an estimate on fixed trajectories. It ignores obstructions, deflections, random spread and any response to changing aim.

The aim collection produced 33,674 labeled examples from 34,624 releases across 48 starts in both seats. The rest lacked an observed intercept before termination. Every fifth start, with both seats together, selected the ridge penalty from 20, 200, 2,000 and 20,000. Penalty 20 reduced mean absolute residual on those 6,320 development examples from 70.28 to 57.46 pixels. The fraction within 45 pixels rose from 30.38% to 44.94%. Examples within a match are correlated. These percentages describe trajectory estimates. Direct hit rates remain unknown. The final aim model was refit on all examples.

## Development results

* `start.json` screened 18 Wild loadouts and movement settings. `fixed.json` chose alternating as the fixed control among eight tactics. During development only, secondary rankings used remaining health fraction differences.
* `paired.json` compares the first option learner to fixed on ten starts at 1,500 ticks. Against Squall the result changed from 0 wins, 9 losses and 11 draws to 0 wins, 5 losses and 15 draws. Score gain was 10 percentage points with a paired 95% interval of −2.5 to +22.5. Cover repeated every ordered outcome and both policies' aggregate tick counts. This panel supplies only ten starts and no persuasive evidence of transfer.
* `diagnose.json` records six games per policy. The fixed player spent 80% of ticks within roughly 92 camera pixels of a wall. The rival never came within 300 pixels while visible. `second.json` screened 16 pressure and aim settings on four starts. The fixed baseline remained first.
* `blend.json` compares the fixed tactic and five learned variants on eight fresh starts per seat, with the ranking specified in [the follow-up plan](confirmation.md). The aim model alone led at 2 wins, 2 losses and 12 draws versus fixed at 0 wins, 5 losses and 11 draws. Both the option learner alone and both models combined finished 0–5–11. The screen chose unscaled aim alone for confirmation.

## Reproduction

Run from `rikhil/` after setting up the pinned simulator. The full replay runs each stage in order with at most three simulation workers. It regenerates both sets of camera features in memory, checks the resulting weights, summaries and ordered records against the frozen files, and ignores wall time and worker count. The tests use compact records and do not require saved feature caches.

```sh
node --test test/fanselect.test.js
node season7/fanselect/reproduce.js
```

For a new independent panel one can supply an alternate seed, number of starts, roster, control and layout to `evaluate.js`. The seed range is [1210000000, 1220000000). Keep new assessment starts separate from all starts in the saved JSON. Example command for the selected policy and its matched control:

```sh
node season7/fanselect/evaluate.js season7/fanselect/aim.json 1210900000 12 Squall matched standard
```

`train.json` retains the option training schedule and ordered branch records. Each tuple is [return, signed outcome, duration, damage taken, damage dealt]. `target.json` summarizes intercept coverage by start and seat. The transient vectors are omitted. To refit from an existing local cache, use `node season7/fanselect/reproduce.js --cached-features` after writing the stdout of `collect.js` and `target.js` to `runs/s7/fanselect-collect.json` and `runs/s7/fanselect-target.json` respectively. `confirm.json` stores [outcome, ticks, timeout] ordered by ascending start then seat 0 and 1. Draws are worth half a point, with no health tiebreak. Intervals resample 4,000 times by start, keeping both seats and matched controls together.
