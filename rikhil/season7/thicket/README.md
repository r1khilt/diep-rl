# Thicket

A Gunner Trapper residual for frozen Orrery. The Surge classifier requires both a triangle of radius 15 and a small hostile circle of radius 7 within 30 ticks. All cues come from the observed frames. The fallback advances even when Thicket overrides a command.

The search combines Surge's prospective movement costs, Bramble's trap association and line-of-sight scoring, and Drift's command delay estimates. A new lateral planner compares five crossing routes. Each route projects the trap's sideways travel under drag, penalizes blocked approaches and adds a small cost for switching routes. The selected route shifts the chosen direction before snapping to legal input. A separate aim correction accounts for target velocity and staggered releases.

## Reproduce

From rikhil with Node 26, run sequentially.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
mkdir -p runs/s7
node --v8-pool-size=1 --single-threaded-gc season7/thicket/games.js
node --v8-pool-size=1 --single-threaded-gc season7/thicket/mine.js
node --v8-pool-size=1 --single-threaded-gc season7/thicket/train.js
node --v8-pool-size=1 --single-threaded-gc season7/thicket/refine.js
node --v8-pool-size=1 --single-threaded-gc --test test/thicket.test.js
node --v8-pool-size=1 --single-threaded-gc season7/thicket/guard.js
node --v8-pool-size=1 --single-threaded-gc season7/thicket/evaluate.js evaluate 0 6
node --v8-pool-size=1 --single-threaded-gc season7/thicket/evaluate.js report 0
node --v8-pool-size=1 --single-threaded-gc season7/thicket/controls.js
```

The starting opponent is Wild's first-wave class 32. The 128-game diagnostic saw 111 Orrery wins, 16 losses and one draw. We generated two independent pools of mutations against Orrery. Each uses four generations of ten candidates on eight starts, both seats, with the top three retained each generation. A pool contributes the three highest-scoring distinct policies across all generations, excluding the original, direct variants and any already registered pool. Rankings on so few starts are noisy. These are opponents selected against the baseline, so the comparison on that group tests targeted robustness.

Eight generations screen nine controllers and the frozen baseline on 16 games each. Search and selection use the original, direct mutations 0–2 and pool A. The screen compares the last four survivors with and without a requirement for two gaps in the observed feed, plus Orrery. The best nonbaseline candidate proceeds. An unchanged controller tied Orrery at 84 wins in 96 games. A second search optimizes aim over six generations of eight variants and the baseline on interrupted feeds. A final screen of 80 games each compares the baseline, four aim controllers, two gated variants and a movement controller from the first search. Validation uses fresh starts with both seats, eight modes, the original, mutations 3–7 and pool B. The additional opponents share a policy family. They are not independent samples from the full policy space.

The paired score gives half a point for draws. The 95% intervals use 4,000 bootstrap samples of starts stratified by opponent and mode, keeping both seats together. The matched array follows schedule(0,6) and records outcomes, ticks, changes and detector flag. Transition matrices use baseline rows and candidate columns ordered loss, draw, win. Controls report full minus ablated score.

## Negative result

**Keep Orrery unchanged.** The second screen selected an aim-only correction with an irregular timing gate, scoring 62 wins in 80 games versus 60 for Orrery. Neither lane changes nor opening offsets survived. The fresh paired score difference was −0.23 percentage points (95% interval −1.74 to +1.27). Thicket converted 22 losses into wins while losing 24 previously won games.

| Group | Games per policy | Orrery wins | Thicket wins |
|---|---:|---:|---:|
| Original | 96 | 85 | 83 |
| Five mutations | 480 | 422 | 418 |
| Three evolved opponents | 288 | 254 | 258 |
| All | 864 | 761 | 759 |
| Seat 0 | 432 | 379 | 382 |
| Seat 1 | 432 | 382 | 377 |

Burst wins rose from 61 to 64 out of 108, short-delay wins fell from 101 to 98 and uneven wins fell from 103 to 101. The other five conditions were unchanged. The detector recognized 809 of 864 target games and the controller changed 300. None of 662 unrelated checks fired the detector, including the extra Auto Trapper checks.

For offline replication only, pass candidate.json's model to createThicket(model,side,base) with an instantiated Orrery. The candidate report covers 6,656 games and 2,260,625 ticks across opponent mining, searches, selection and paired evaluation. The diagnostic contributes 128 games and 45,513 ticks and the negative audit contributes 662 games and 296,323 ticks. Counts exclude unit tests.

Removing the gate yielded 746 wins and one draw. Removing the travel-distance term from lead yielded 767 wins. Full minus control differences were +1.45 points (−0.23 to +3.13) and −0.93 (−2.20 to +0.35), respectively. These exploratory controls do not establish a better replacement. The ungated control ran 864 additional games. The lead control ran 300, reusing unchanged outcomes outside the active correction. Total simulator usage was **8,610 games and 3,028,354 ticks**.
