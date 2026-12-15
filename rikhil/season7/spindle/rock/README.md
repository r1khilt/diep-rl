# Arc

**Rapid 5 with Arc scored 95.83% against the first-wave Rocketeer on fresh starts, up from 89.29%.** The largest gain came on cluttered, wide starts where the opponent could stay outside the camera. Against five new mutations the score rose from 90.95% to 99.05%.

## What changed

Early attempts to force a sustained lateral arc while the body was visible did poorly. Replaying the first full panel with `inspect.js` showed losses in which the opposing body had never appeared. The existing camera tracker continued to see inbound tracks.

Arc uses the visible circular objects from `sextile/observe.js` and the signature detector in `sextile/lock.js`. It can act before a body appears or after the last sighting is more than 12 ticks old. It ranks incoming radius-18 tracks by range and observation age and extends the selected track backward to estimate where to search. The estimate lasts up to 62 ticks. A small lateral sweep alternates every 46 ticks. The existing robust movement planner then corrects the proposed heading for incoming objects. Rapid 5 retains aim. The body becoming visible immediately returns control to Rapid 5.

Use `createArc(params, side, pilot)` from [index.js](index.js) with [local.json](local.json) and the frozen Rapid 5 actor. The deployed controller has no opponent label, seed, transport configuration or simulator state. It uses the arena size, delivered camera and pilot command. The evaluator checks health separately.

## Frozen evidence

| Rival panel | Games per arm | Rapid 5 | With Arc | Difference in percentage points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Original rival on fresh starts | 336 | 89.29% | 95.83% | +6.55 [3.42, 9.67] |
| Five unseen mutations | 420 | 90.95% | 99.05% | +8.10 [6.07, 10.12] |
| Three stock openings | 336 | 95.54% | 97.92% | +2.38 [0.60, 4.17] |
| Ten other classes | 280 | 95.18% | 95.18% | Zero activations |

The original rival panel improved 36 outcomes and worsened 10. Outright losses fell from 32 to 14 and draws from eight to zero. Losses by tick 350 increased from seven to nine. The clean setting gained 39.58 percentage points, while near lost 12.50 and far and uneven each lost 4.17. These slices contain 24 games per arm. Small samples and shared pilot families limit generalization. The other-class panel can detect unintended interventions but cannot rule out rare false activations.

Each panel above balances 14 delivery and layout settings. Each layout runs in both seats. A win counts one, a draw half. Intervals use 4,000 bootstrap resamples of paired two-seat starts within each rival and setting. The off-class panel has a single start per cell. No interval is estimated for it.

## Ablation

On 128 new matchups per arm across clean, open, sampled and burst, the baseline scored 73.83%. Offscreen search alone regressed to 61.72%. Robust defense alone reached 87.89% with 23 draws. The combination reached 95.31% with zero draws, an improvement of 7.42 points over defense alone [1.95, 12.50]. It still lost six games versus four for defense alone.

The development screen covered seven controllers on 100 lagged games each. Six arms then played 168 games each across all settings. A focused seven-arm search covered 64 more games per arm. The selected configuration scored 98.44% to Rapid 5's 77.34% there. All later starts were disjoint.

## Reproduce

From `rikhil/` with simulator dependencies built, run `sh season7/spindle/rock/recipe.sh`. Then run `S4_MAX_WORKERS=1 S4_WORKERS=1 node --v8-pool-size=1 --single-threaded-gc --test --test-concurrency=1 test/spindle-rock.test.js`. The optional diagnostic command is `node --v8-pool-size=1 --single-threaded-gc season7/spindle/rock/inspect.js`.

The [ledger](report.json) covers 5,412 duels and 1,937,178 ticks. Diagnostic replays, timing and tests are excluded. Each stage records ordered tasks and tuples of outcome, duration and active frames per controller. [Timing](cost.json) on 10,171 identical delivered frames and seven passes measured 45.46 µs median CPU per frame for Arc versus 41.78 µs for Rapid 5.

## Play and check the second simulator

Select **Arc** in the [arena](http://127.0.0.1:8090/) or use the exported [weights](../../../models/arc.json) with the standard agent registry. Haven 2 remains the default. The [interactive comparison](http://127.0.0.1:8765/studies.html?study=arcnovel) includes individual seat results. The [component check](http://127.0.0.1:8765/studies.html?study=arcablate) separates search and defense.

In the [sibling simulator](http://127.0.0.1:8765/studies.html?study=arcsiblingnative), Arc faced the original Rocketeer and eight new variants on 16 new layouts each, in both seats. Rapid 5 recorded 264 wins, 22 losses and two draws. Arc recorded 284 wins and four losses. The gain was **6.60 percentage points** [3.65, 9.90]. The same layouts with a settled camera gave identical outcomes and durations. In a [separate control](http://127.0.0.1:8765/studies.html?study=arcothernative) against eight other classes, both policies won 91 and lost five. Camera settlement changed some game traces but the two policies still agreed exactly within each camera mode. The cameras share layouts, so the second pass is a diagnostic. Both simulators share ancestry, and neither measures performance against humans.

From `rikhil/` run the following commands to check the saved records and start a test duel. To regenerate the second-simulator results use `S4_WORKERS=1 S4_MAX_WORKERS=1 node season7/arc/away.js run sibling other` in a clean run directory with the [sibling checkout](../../polar/away.js) available.

```sh
node season7/arc/release.js verify
node season7/arc/away.js report sibling other
npm run duel -- 2130300000 Rocketeer standard 0 60 Arc
```

## Second simulator replication

The [larger replication](http://127.0.0.1:8765/studies.html?study=arcrepeatnative) used 12 further Rocketeer variants, each on 32 layouts and both seats. Their full actor hashes were distinct from the first nine. The 768 native games per player gave Rapid 5 **676 wins, 85 losses and seven draws**. Arc finished with **762 wins and six losses**. The score improved from 88.48% to 99.22%, a gain of 10.74 points [8.66, 12.89]. Three former wins and one draw became losses. Both camera variants produced the same outcomes and durations. Report the primary comparison once. The 3,072 executed duels across actors and cameras took 1,422,120 ticks.

Check the saved evidence with `node season7/arc/away.js report repeat`. Use `S4_WORKERS=1 S4_MAX_WORKERS=1 node season7/arc/away.js run repeat` to regenerate it using the sibling simulator and a clean run directory.
