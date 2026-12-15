# Marlin

**Keep Windrose as the default.** The selection gain did not hold across independent Factory panels. The table reports win plus half-draw percentage and an approximate 95% interval on the paired difference in percentage points. Each seed is one cluster of two seats. The intervals describe variation across simulated starts on these particular rosters. The selection interval ignores model selection and is descriptive only.

| Panel | Games per arm | Windrose | Marlin | Paired change and interval |
| --- | ---: | ---: | ---: | ---: |
| Selection among five challengers | 1,008 | 78.82 | 81.50 | +2.68 [0.43, 4.93] |
| Training rivals on fresh starts | 1,728 | 80.79 | 80.70 | −0.09 [−1.79, 1.62] |
| Three held-out specialists and three new mutations | 1,728 | 86.52 | 87.24 | +0.72 [−0.80, 2.25] |
| Kitehawk alone | 864 | 67.30 | 67.07 | −0.23 [−2.88, 2.41] |

The selected controller reads only the delivered camera, arena size and frozen pilot command. When a square body and minion have been observed, it projects relative minion motion eight ticks ahead. The signed imbalance steers away from the denser side. The selected radial coefficient increases commitment through a dense wave. The pilot keeps aiming unless the body has been absent for at least 90 ticks or has never been seen. Before first sighting, interception requires a slow radius-17 track spanning four consecutive observations plus a simultaneous radius-9 pellet. A visible round body vetoes the change. This is a heuristic and false activations against other classes remain unmeasured.

Use `marlin(createAgent(windrose, side), side, local)` from `index.js`, with `models/windrose.json` and `season7/marlin/local.json`. Nine timing rounds on 3,051 identical Factory camera frames measured median CPU time of 34.0 vs 31.3 microseconds per frame on the local machine. This excludes episode startup. No registry changes are required to reproduce the experiment.

## Reproduction

From `rikhil/`, with simulation dependencies built, run `sh season7/marlin/recipe.sh`. Run tests with `S4_MAX_WORKERS=1 S4_WORKERS=1 node --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/marlin.test.js`. Timings depend on machine load.

The first study used 39,216 duels and 8,164,290 ticks excluding timing, diagnostics and unit tests. Eight preliminary screens cover transverse sidestepping, paired barrel targeting, pressure and rush variants, multi-step projectile forecasting, scouting, combined controls and early wave interception. The cross-entropy search in `fit.js` trained a separate 14-coefficient pursuit policy over 10 rounds of 10 candidates, 42 common starts and two seats per round. It retained the top four by outcome discounted by up to 10% for duration. The resulting final and midpoint means lost selection to the simpler combined control. The exported eight parameters come from finite search. None of the independent panels fed back into this fit.

Every confirmation panel covers 12 settings including sampled input, delayed or dropped frames, arena clutter, open starts and perturbed physics. Outcomes use true HP only in the evaluator, with draws for mutual death or both alive at 1,500 ticks. Raw rows remain under ignored `runs/s7/marlin-*`. The published report contains aligned row hashes, scores, seat-paired intervals and per-setting breakdowns. Scores in JSON use fractions. Paired counts are improved, unchanged and worsened outcomes.

## Follow-up on angular uncertainty

A separate 3,360-duel screen after freezing Marlin tested six corrections to Windrose across eight delayed or irregular settings using the training roster and new seeds. The controller mixes angular predictions for plausible releases and only overrides the pilot if estimated coverage improves by a margin. The strongest setting tied Windrose at 392.5 points in 480 games. More aggressive intervention lost as much as 26.5 points. This screen did not change the frozen candidate or enter its independent results.

## Archive

[Outcomes](outcomes.json) stores the three confirmation panels in schedule order. Every row holds the Windrose result, its duration in ticks, the Marlin result and its duration. Results are −1, 0 or 1. `node season7/marlin/archive.js verify` reconstructs the task rows and recomputes the archived hashes, score differences, intervals and subgroup reports. The full ledger including the angular uncertainty screen records 42,576 games and 8,823,362 ticks.
