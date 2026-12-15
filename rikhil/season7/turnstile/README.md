# Turnstile

A camera-only movement wrapper for frozen Equinox. From an agent dispatcher, remove the turnstile key before constructing the base agent, then pass the JSON in local.json, arena side and that agent to createTurnstile. No change to common dispatch is required for these experiments.

The detector watches five consecutive releases four ticks apart near a visible opposing tank. It requires forward radius-14 circles and rejects incompatible headings or sizes. Alternating double groups distinguish Triplet from the single groups of Twin. The learned choices wait 300 and 120 ticks respectively after detection and then reverse lateral movement every 40 ticks, holding different target distances. Both retain the frozen aim and return to Equinox on loss of sight. These cues depend on cadence. Reduced reload, camera gaps and late visibility can prevent activation.

## Reproduce

Run from rikhil/ on one worker. All simulations here run directly in the Node process. Each duel has a 1,500 tick cap. Regeneration overwrites experiment artifacts.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node --test --test-concurrency=1 test/turnstile.test.js
node season7/turnstile/run.js
node season7/turnstile/train.js 1 24
node season7/turnstile/check.js 1
```

The 288-game screen tested direct approach, pursuit from the last position, lateral pressure and timing. Full charges were poor against Triplet. Training retained Equinox aim and searched 24 seeded movement configurations plus a fixed strafe proposal against the frozen fallback. For each class the initial round used six starts, then six survivors faced 16 more starts and two finalists faced 42. Both seats played every start. Rank by cumulative terminal result plus a bonus up to 0.16 for faster wins and 0.07 times remaining health fraction advantage. Original opponents and only standard and physics modes were used for selection.

Verification compares both controllers on fresh starts, held-out arena and open modes, and four independently mutated Wild policies per class. Paired bootstrap intervals resample starts within modes, with both seats together. Activation counts cover separate control duels across the entire available Equinox recipe roster outside the two targets, plus Equinox itself. These are finite checks. A clean sample cannot rule out false activations in future games. The unmodified Equinox fallback is called every tick and identical outcomes are asserted when no command is overridden.

## Results

| Verification set | Games per controller | Equinox W/L/D | Turnstile W/L/D | Point gain (95% paired interval) |
|---|---:|---:|---:|---:|
| Triplet fresh | 64 | 13/0/51 | 47/6/11 | +21.88 [13.28, 29.69] |
| Triplet held modes | 64 | 15/0/49 | 49/15/0 | +14.84 [2.34, 25.78] |
| Triplet changed policies | 96 | 40/2/54 | 76/6/14 | +16.67 [10.94, 22.92] |
| Twin fresh | 64 | 52/0/12 | 58/3/3 | +2.34 [−3.13, 7.03] |
| Twin held modes | 64 | 44/0/20 | 59/5/0 | +7.81 [0.78, 14.84] |
| Twin changed policies | 96 | 70/0/26 | 92/1/3 | +10.94 [6.25, 15.63] |

Across 224 independent starts (448 duels per controller), Equinox scored 75.89% and Turnstile 88.50%, a 12.61 percentage point gain [9.60, 15.63]. Of 212 baseline draws, 154 became wins and 28 became losses. Eight baseline wins turned into losses. Total losses increased from two to 36. This is a worthwhile trade for half-point draws, with greater risk of elimination. The fresh Twin result alone is inconclusive. No activation occurred in 248 control duels against 42 other policies, including 24 games each against Spread Shot, Hunter, Predator and Sprayer.

| Stage | Duels | Ticks |
|---|---:|---:|
| Exploratory screen | 288 | 178,763 |
| Policy search | 1,576 | 1,534,588 |
| Matched comparison | 896 | 848,210 |
| Other controls | 248 | 126,290 |
| Total | 3,008 | 2,687,851 |

Totals exclude unit tests and short camera probes. Results apply to this offline simulator.
