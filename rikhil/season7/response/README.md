# Response

Response is a nonlinear alternative to the [Contact](../contact/README.md) ridge policy. It consumes exactly the same frozen randomized logs. It does not collect new training games. It retains the old camera, decision time, frozen Intercept pilot, three interventions and 96-tick window.

## Decision

A no-op Contact actor emits the original 18 camera features. A second copy processes the same frozen Intercept command and executes the selected option. The pilot advances once per delivered frame. The probe exits after the decision. Neither branch sees the simulator outcome, the logging seed, the rival name or the scenario. The model chooses among untouched Intercept, Focus, Shelter and Tails.

Each of 20 ensemble members draws a bootstrap sample of starts with both seats together. It fits a separate uplift regression for each alternative on observed paired changes in game points. Each regression uses the original features and 24 nonlinear features made from random sparse tanh projections. Ridge penalties are 4.9 on the intercept, 14 on the original features and 21 on the new features. Each prediction is clipped to the possible point difference of −1 through +1.

The ensemble averages predicted gains and subtracts a multiple of the sample standard deviation across members. An alternative must clear a 0.01-point margin. Dispersion includes differences between random features and bootstrap samples. Its scale has no confidence-level interpretation. Greedy uses the same fitted members with no penalty or margin.

## Offline checks

The trainer first runs the original Contact shard audit and reproduces the original ridge fit and training-selected constant. It keeps every fifth block of 16 starts for untouched logged validation. The remaining four blocks per cycle define four cross-fitting folds. A fold never uses its own labels for prediction. Both seats stay in one fold. The pilot uses the preset risk multiplier 0.75. For archives with at least 512 fitting starts, the trainer selects among 0.5, 0.75, 1 and 1.25 using cross-fitted doubly robust mean gain minus one standard error. It refits the ensemble on all four fitting folds and measures the selected policy on the fifth block.

Each logged start includes unchanged Intercept and a uniformly sampled alternative in both seats. For a chosen alternative the doubly robust gain is the predicted value plus three times the observed residual when the logged alternative matches. Abstention has zero incremental value by construction. All policies share the same outcome model for these estimates. Validation reports direct predictions, inverse propensity estimates, matching counts and 3,000-bootstrap intervals resampling whole starts. They are noisy when few actions match. The cross-fitted intervals are tuning diagnostics and omit uncertainty from refitting.

## Reproduce the small pilot

Run from `rikhil/` with Node 26.5.0 and the original Contact pilot artifacts. The two inputs are `runs/s7/contact-pilot-in.json` and `runs/s7/contact-pilot.json`. The Contact reproduction instructions generate them if needed.

```sh
S4_MAX_WORKERS=2 node season7/response/pilot.js
node season7/response/cost.js
node --test --test-concurrency=1 test/response.test.js
```

The [actor](local.json) includes Intercept and the trained ensemble. The [pilot record](pilot.json) contains cross-fit diagnostics, logged validation, online returns and option choices. The [cost record](cost.json) measures the warmed CPU cost of each complete actor on shared frames, and the isolated one-off ensemble decision. Actor construction, roster transfer and simulation are excluded from timing. Repeated measurements on one machine do not establish cloud throughput.

## Apply to frozen larger archives

The only dispatcher addition is `createResponse(weights, side, base)` for `weights.response` before Contact and Intercept. Strip the response key to construct the underlying actor. Leave the original Contact collector and evaluator unchanged. For a completed contiguous prefix of Contact shards, a coordinator can prepare a trained actor and paired evaluation input with

```sh
node season7/response/fit.js response-full runs/s7/contact-full-in.json runs/s7/contact-s[0-9][0-9].json
node season7/response/evaluate.js response-check runs/s7/contact-full-in.json runs/s7/response-full.json 1248500000 16
```

The fit output contains the actor in `.model`. The standalone packet embeds the original pilot, best constant, original ridge policy, Response and Greedy. The optional 5,120-game check uses eight rivals and four modes at 1,500 ticks, both seats of 512 fresh starts. A dedicated worker with the prepared packet can run

```sh
S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/response/evaluate.js response-check runs/s7/response-check-in.json
```

The pilot only uses the small archive. The larger commands describe the interface. Each independent confirmation needs a fresh range of 32 seeds per repetition. Within a repetition, results are stored by mode, rival and seat. The evaluator checks pre-intervention contexts, selected actions, unchanged control runs and exact agreement for any policies that selected the same action. Online intervals use 4,000 draws of starts within mode with both seats together.

## Small pilot findings

The input comprised 640 previously logged Contact games. There were 256 randomized comparisons for fitting and 64 for logged validation. For Response, 16 logged interventions matched the proposed alternative. The direct estimate was +5.39 points. Inverse propensity weighting estimated −9.38 points. The doubly robust estimate was −11.21 points with a 95% interval from −23.76 to −0.35. The sparse matches and disagreement with the direct prediction make independent simulation important.

Five actors then played both seats of 32 fresh starts at a 960-tick cap, giving 320 games and 255,965 simulated ticks. Each actor saw the same eight opponents and four modes. A win scores 1 and a draw 0.5. Fixed used Shelter, the alternative with the best mean training difference.

| Actor | Wins / losses / draws | Points | Change vs Intercept, paired 95% interval | Excluded rivals |
| --- | --- | ---: | ---: | ---: |
| Intercept | 39 / 4 / 21 | 77.34% | Reference | 81.25% |
| Fixed Shelter | 28 / 2 / 34 | 70.31% | −7.03 [−14.06, +0.78] | 73.44% |
| Contact ridge | 32 / 5 / 27 | 71.09% | −6.25 [−10.94, −1.56] | 75.00% |
| Response | 31 / 3 / 30 | 71.88% | −5.47 [−10.94, 0.00] | 75.00% |
| Greedy Response | 30 / 4 / 30 | 70.31% | −7.03 [−12.50, −0.78] | 75.00% |

Response differed from the original ridge choice in 12 of 64 games, leaving Intercept alone 25 times and selecting Focus 9 times and Shelter 30 times. Its paired difference was +0.78 points against ridge, interval −2.34 to +3.91, +1.56 against fixed Shelter, interval −3.91 to +6.25, and +1.56 against Greedy, interval −2.34 to +4.69. There is no established advantage over ridge, and unchanged Intercept led the comparison.

On 3,840 shared camera frames replayed five times, median CPU cost per frame was 66.8 microseconds for Intercept, 72.7 for ridge and 76.4 for Response on an Apple M5 Pro. The standalone ensemble decision took 17.8 microseconds median and 21.0 at p95 over 1,000 timed evaluations of eight contexts. The decision runs at most once per game. End-to-end actor wall latency on this shared machine had a much wider tail, with Response p99 at 2.21 milliseconds.
