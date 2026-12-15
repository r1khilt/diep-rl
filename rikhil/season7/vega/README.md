# Vega and repeatability across machines

The [joint study](http://127.0.0.1:8765/studies.html?study=vegajoint) compares Kepler, Shield, Vega and VegaStrand against 48 evolving opponents in four delayed settings. Each policy meets every opponent and setting at two starting positions and plays both seats. A draw scores half. The comparisons use 768 games per policy per machine.

Vega and Shield finished close enough that the ordering is uncertain. The estimated advantage for Vega was +0.65 points [−0.52, +1.82] on macOS and +0.13 points [−0.91, +1.17] on Linux. These paired 95% intervals resample starts within each opponent and condition with seat reversals kept together.

| Controller | [Mac](joint.json) | [Linux](joint-linux.json) | Different results | Different game lengths |
| --- | ---: | ---: | ---: | ---: |
| Kepler | 64.06% | 63.61% | 5 | 10 |
| Shield | 84.57% | 84.83% | 4 | 12 |
| Vega | 85.22% | 84.96% | 7 | 11 |
| VegaStrand | 84.31% | 84.38% | 5 | 13 |

The Mac used a single local worker, the Dedalus Linux job used 14 workers, and both used Node 26.5.0. The game configuration hashes match, including the policies and opponents. Of 3,072 paired records, 2,999 are identical down to both remaining health values. Twenty-one outcomes changed on ten distinct layouts. The two runs also differ in packaging and worker scheduling. This comparison cannot attribute the changes to one cause.

All 21 disagreements replayed exactly against the Mac record on a fresh Mac run, down to the recorded health and duration. The dashboard lists both versions of each player in the same study. Only the original schedule contributes to the unique game count. Linux repeats supply a sensitivity check. None of these are live games.

## Evolving opponents

Five starts in both seats were used for every combination of the 48 evolving opponents and the specified camera settings. These are symmetric feed delays. Each panel compares the same pilot with different timing corrections.

| Effective offsets | Games per arm | Lumen | Shield | Vega | Strand | VegaStrand |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Eight odd settings](evolve.json) | 3,840 | 87.67% | 87.67% | 88.66% | 37.98% | 89.08% |
| [Seven even settings](late.json) | 3,360 | 42.77% | 85.67% | 85.67% | 44.29% | 84.21% |

The base pilot matters most on odd offsets. On even offsets the Shield timing correction already delivers the entire observed gain for Vega. Run `node season7/vega/recipe.js report evolve late` for the paired comparisons.

## Reproduce

From `rikhil/`, verify both sets of records and recompute the uncertainty intervals. The optional Mac command replays every case whose winner or draw differed and compares the result, time and health with the original Mac record. Use `Linux` to compare to the second set instead. A failed replay is a discrepancy to investigate.

```sh
node season7/vega/platform.js audit
node --test --test-concurrency=1 test/vega.test.js
node --single-threaded --single-threaded-gc season7/vega/platform.js Mac
```

In a clean checkout, `node season7/polar/local.js vega joint 1` generates the single-worker result under `runs/s7/`. The parallel runner is `S4_MAX_WORKERS=4 node season7/vega/recipe.js run joint`. Run it in a separate clean copy since it writes the public result.
