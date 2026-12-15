# Auk

The local checkpoint is [Momentum](local.json), a Hunter and Predator aim correction for the frozen Haven2 Spread Shot policy. The pilot receives a rounded camera and public field side. No opponent identifier, transport label, hidden clock, seed, seat or true health enters it. The scorer reads true health separately at the end of each game.

## Two-volley guard

The [guarded follow-up](VOLLEY.md) uses the same Momentum weights. It changed a single game against 46 unrelated classes in 920 trials, with no change to the result. It gained 6.42 points on the selected hard panel. Use `{...read('models/haven2.json'),auk:{...read('season7/auk/local.json'),volley:true}}` with `createAgent` to replay this variant. The default arena bot stays unchanged.

## Recovering an interrupted multi-island search

With an archived partial result at `runs/s7/wild7-auk-main-partial.json`, run `S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/wild/auk-search.js resume main`. The runner checks the completed islands, including their proposals, rankings, seeds and trial counts. It plays only missing islands and keeps the downloaded file intact. A local continuation must include the same saved islands without changes. If there is an unbundled working file for an incomplete island, the coordinator stops before overwriting it.

Once complete, `node season7/wild/auk-search.js unpack main` validates the entire bundle and writes each missing island to the local results directory for selection. A repeated unpack checks matching results and refuses conflicts.

## Local evidence

**Keep Haven2 as the general default.** Auk beat the eight changed and alternative pilots by 7.20 percentage points, but its score against the two original pilots was indistinguishable from Haven2's. The detector sometimes changed aim against unrelated classes, which cost points across each wider panel. A narrower detector is needed before considering general use.

| Detector | Fixed pilots W/D/L vs Haven2 | Fixed gain and paired 95% interval | Hard panel W/D/L vs Haven2 | Hard gain and paired 95% interval |
| --- | --- | --- | --- | --- |
| Initial | 772/1/123 vs 774/1/121 | −0.22 [−2.34, +1.90] | 819/2/75 vs 755/1/140 | +7.20 [+5.02, +9.38] |
| Fast launch | 570/1/101 vs 573/4/95 | −0.67 [−3.35, +2.01] | 801/0/95 vs 751/0/145 | +5.58 [+3.57, +7.59] |
| Paired speeds | 578/2/92 vs 580/0/92 | −0.15 [−3.20, +3.05] | 801/0/95 vs 725/0/171 | +8.48 [+6.47, +10.60] |

On the initial hard panel, the six screened mutations gained 4.69 points together and the two alternative openings gained 14.73. One mutation declined 2.68 points. Changes in opponent composition can materially change the total. On the unrelated-class panels the initial detector changed commands in 18 of 368 games, costing 1.22 points. Fast launch changed 27 of 920, costing 0.54 points. Paired speeds changed 16 of 920, costing 0.27 points.

The [audit](audit.json) totals 32,080 simulated games, 9,909,434 ticks and 5,362 paired starts through the paired-speeds follow-up. It counts 20,928 original games and 5,576 per follow-up. The 2,653.708 seconds sum worker times excluding setup, timing and test replays.

| Timing run | Delivered frames | Haven2 µs/frame | Auk µs/frame |
| --- | ---: | ---: | ---: |
| [Initial](cost.json) | 10,683 | 34.76 | 38.74 |
| [Fast launch](guard-cost.json) | 11,710 | 35.41 | 40.03 |
| [Paired speeds](pair-cost.json) | 10,752 | 32.75 | 36.24 |

Each timing run uses identical Haven2 camera histories for both actors, two warm-ups and the median of seven passes. Cross-run absolute times depend on the host and the sampled games.

## Controller

The [agent registry](../../season4/agents.js) accepts Auk as an optional wrapper. To run the original Momentum specialist on a public camera stream, supply the arena side length and the two frozen checkpoints.

```js
import {createAgent} from './season4/agents.js'
import {read} from './season6/common.js'

const bot = createAgent({...read('models/haven2.json'), auk:read('season7/auk/local.json')}, 3000)
```

To reproduce the independent search package, run `node season7/wild/response-pack.js 131 auk main` from a disposable checkout. This prepares the input without provisioning a machine. Check the plan with `python3 -B season7/cloud/launch.py plan131.json --check`. The [search verifier](../wild/auk-search.js) regenerates the populations and rankings for each of the 14 islands. Once all results have been retrieved, run `node season7/wild/auk-search.js unpack main`. The [64-game fixture](island.json) exercises packaging and accounting separately from the main search.

The [tracker](track.js) associates hostile circles across observations and retains six ticks of evidence. An approaching smaller circle followed by a larger one in the same lane can trigger the correction even when their velocity measurements arrive in different images. The ordinary pilot continues receiving every delivered frame.

[Momentum](predict.js) uses the Drift estimator to match outgoing projectile groups to recent commands and infer a likely release slot. A constant-velocity estimate leads the visible body for the delay and projectile travel time. The predicted camera displacement is subtracted before choosing which side of the fan should cross the target. When no body is visible or the pilot is not firing, aim stays with Haven2. Movement and firing decisions are unchanged. Other candidates used a short causal archive of prior turns, multi-slot prediction and a route planner with possible control delays. The selected local checkpoint has online displacement learning disabled.

## Development evidence

* The [initial audit](scout.json) covered 784 games on 14 conditions. Haven2 won 660. Both recognition rules triggered at some point in all 784 games, so total recognition coverage did not explain the losses. Against Predator the lowest scores were 13/28 in sampled and 14/28 in physics. Hunter had 17/28 in sampled and 18/28 in burst.
* In the [first probe](probe.json), direct pursuit won 61 of 96 games and direct body aim won 23 with one draw. Haven2 won 90. This motivated preserving the Spread Shot release pattern. On a new, difficult [timing panel](hypotheses.json), Momentum scored 76.5 of 100 versus Haven2's 66.
* The [local search](search-0.json) evaluated 20 candidates for 11 generations on changing pilots. Each had two original and two mutated opponents, four modes, one paired start per cell and a 1,250-tick limit. Ranking uses 80% score, 10% worst mode, 10% worst class and a small final health term (0.105 times the average health difference divided by 180).
* Six recurring leaders and three timing controls joined Haven2 in a [168-game shortlist](short.json) per actor. The [qualifier](qualify.json) compared three finalists, with and without timing restrictions, on six opponents across eight modes. Momentum scored 252 wins, one draw and 35 losses versus Haven2's 234 wins and 54 losses. An evolved controller restricted to feeds outside the every-other-tick pattern also scored 252.5 points. Momentum had the higher ranking fitness. All those games guided selection.

## Verification design

The checkpoint was frozen before the evaluation panels. Starts are distinct across stages and paired across policies, with both seats. A win earns one point and a draw earns half. The 95% intervals use 4,000 paired bootstrap samples of complete starts within each fixed opponent and condition. These intervals quantify variation across starts in the simulator. They cannot establish live-game performance.

1. The [fixed panel](fixed.json) uses the two original rivals, all 14 conditions and 16 starts per cell.
2. A separate [screen](screen.json) challenged Haven2 alone with ten mutations of each class. The three highest scoring opponents per class, with a small remaining-health term, entered the [hard panel](hard.json) along with one alternative opening per class. The eight opponents and all test seeds differ from development. Each opponent plays four paired starts per condition. No model is fitted to these outcomes.
3. The [other-class panel](other.json) checks all 46 remaining classes on center, sampled, burst and physics. Its one paired start per cell is a specificity check and provides no measure of within-cell uncertainty.

## Follow-up recognition tests

The initial other-class check revealed accidental activation on Sprayer, Skimmer, Gunner and Spread Shot. Two follow-ups used the same Momentum parameters and added a second check outside the original controller. Each used new starts for all panels and new opponent mutations. Those pilots were screened against Haven2 alone. Alternative openings and the original fixed pilots were reused. These are development follow-ups, so raw differences between rows cannot isolate the effect of switching the detector.

* [Fast launch](guard.js) requires an additional large circle moving at 33–42 pixels per tick, recently seen near an opposing body, travelling approximately radially from there toward the player. False activations remained on Triplet, Sprayer and Spread Shot.
* [Paired speeds](pair.js) checks the nearest earlier circle of each size over at most four ticks, requiring both speeds, direction and projected separation to agree. False activations remained on Sprayer, Skimmer and Spread Shot.

The two follow-ups use 12 starts per fixed opponent and condition, four per changed pilot and condition, and two starts per unrelated class and condition. The fifth unrelated condition is far. Neither follow-up comes from the cloud search. The detector and policy module used by the original evolutionary search remain frozen.

## Reproduction

From `rikhil/`, use the pinned simulator and Node supporting `import.meta.main`. These commands verify the published evidence. The audit rebuilds the local mutation sequence, rankings, selected model, hard rival sets, match counts and intervals.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test test/auk.test.js
node --single-threaded-gc --v8-pool-size=1 season7/auk/audit.js
```

The following longer recipe reruns all local simulations and writes working packets under `runs/s7/auk-*`. The guard scripts load the original published local.json. Check the new winner matches it before comparing follow-ups. Timing varies with host load.

```sh
auk_stage() {
  node --single-threaded-gc --v8-pool-size=1 "season7/auk/$1.js" "${2:-}"
}
for stage in scout probe hypotheses; do auk_stage "$stage" || exit 1; done
auk_stage search 0 || exit 1
for stage in choose verify cost; do auk_stage "$stage" || exit 1; done
cmp runs/s7/auk-local.json season7/auk/local.json || exit 1
for stage in guard-study guard-cost pair-study; do auk_stage "$stage" || exit 1; done
auk_stage guard-cost --pair
```

Searches numbered 1–14 use disjoint seeds. The combined study below reads the 15 published search packets and uses new seeds for selection and measurement.

## Recovery and extended search

The [14 additional searches](islands.json) cover 98,560 games and 37,310,372 ticks. Each search used 11 generations with 20 players and 32 games per player. The earlier search numbered zero remains separate. All 154 generations regenerate their player parameters, ranks, conditions and counts from their seeds. These are training games. Evaluation of the combined leaders uses fresh layouts.

Twelve finished searches came from a verified partial cloud download. Two completed locally. One saved pilot rounded a tiny negative change in the `shift` parameter to negative zero, which JSON stored as zero. The exact comparison stopped when it re-created the signed zero. The generator now normalizes rounded zeroes before a game. The coordinator accepted the complete saved shard after regenerating its participants and validating all records. The archived total counts each match once. It excludes wall time because the interrupted coordinator did not measure the full local extension.

From `rikhil/` run `node --test test/auk-bridge.test.js` to audit the archive. To regenerate just the 14 searches without provider access, use the following in a fresh run directory.

```sh
S4_MAX_WORKERS=1 node --input-type=module -e "import {train} from './season7/wild/auk-search.js'; await train('wild7-auk-main','main')"
node season7/wild/auk-search.js verify main
node season7/wild/auk-search.js unpack main
```

If a complete local shard exists after a coordinator failure, `node season7/wild/auk-search.js recover main 9` verifies and appends shard nine to an incomplete local bundle. This requires an unchanged verified download in `runs/s7/wild7-auk-main-partial.json`. A partial or previously counted shard is rejected.

## Combining 15 searches

One leader per search joined four reference pilots in a 19-way screen. Nine variants competed in the second round. The best challenger was [S10G5A5](merge-local.json) from the tenth numbered search. A separate screen used Haven 2 alone to find six difficult Hunter and Predator opponents, then added one alternate opponent of each class. The audit verifies that all eight are distinct from the opponents used in the search and selection rounds.

| Opponents | Games per player | Haven 2 wins / losses / draws | Auk wins / losses / draws | Change in points with paired 95% interval |
| --- | ---: | ---: | ---: | ---: |
| [Fixed Hunter and Predator](merge-fixed.json) | 896 | 783 / 112 / 1 | 757 / 118 / 21 | −1.79 [−4.07, 0.56] |
| [Eight difficult opponents](merge-hard.json) | 896 | 749 / 147 / 0 | 792 / 86 / 18 | +5.80 [3.68, 7.87] |
| [Other 46 classes](merge-other.json) | 368 | 342 / 21 / 5 | 332 / 27 / 9 | −2.17 |

The improvement on difficult opponents did not carry over to the fixed pair. The model also intervened in 19 games outside its intended matchups. The last row uses one layout per opponent and setting, so resampling layouts within a cell gives no uncertainty estimate. We kept this model out of the arena. Median time on 10,914 shared frames rose from 33.0 to 39.5 µs. The combined selection, screen and evaluations add 10,704 games and 4,179,613 ticks to the ledger. Training games already in the archive count once.

From `rikhil/`, verify the committed comparison with `node season7/auk/merge.js verify` or replay the new rounds in a clean results directory.

```sh
node season7/auk/choose.js --merge
node season7/auk/verify.js --merge
node season7/auk/cost.js --merge
node season7/auk/merge.js save
node --test --test-concurrency=1 test/auk-merge.test.js test/auk-bridge.test.js test/auk.test.js
```
