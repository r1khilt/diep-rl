# Starling

Starling adds a shared controller for Hunter and Predator above frozen SextantGRU, which already includes HaloAim. It reuses the HaloAim paired-circle detector and move rollout and Drift's causal lag estimate. A second tracker learns from the observed opponent body. No class ID, transport label or future frame enters the controller.

The tracker compares coasting, constant velocity, a recent velocity change carried forward with drag, and stopping. It scores old forecasts against newly visible positions 12–18 ticks later. Exponentially weighted displacement errors determine a soft mixture for the next intercept. A gap over six ticks flushes pending forecasts and velocity. Past error estimates survive. A learned mixing coefficient blends the resulting angle with the frozen action on the shortest arc. The frozen pilot advances even while a correction is active.

## Reproduce

Run from rikhil on Node 26. All simulations are sequential.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
mkdir -p runs/s7
node season7/starling/games.js
node season7/starling/train.js
node --test test/starling.test.js
node season7/starling/audit.js
node season7/starling/evaluate.js evaluate 0 8
node season7/starling/evaluate.js report 0
```

The initial 96-game check used the two original policies. Search uses the originals and variants 0–2 on new seeds, emphasizing interrupted feeds. Ten generations retain four candidates and sample six mutations. The selection screen compares the frozen policy, four survivors, four aim-disabled controls and four restricted to inferred half-rate or jitter. The highest scoring nonbaseline candidate proceeds even if it loses to the baseline. The objective is win minus loss with small health and speed terms.

Validation uses eight new starts per mode per opponent, both seats, eight modes and two classes. Each class includes the original and variants 3–7. Scores award half a point for a draw. Paired 95% intervals resample starts with both seats together 4,000 times within each fixed opponent and mode. These intervals do not quantify uncertainty across unseen opponent families. Transition matrices use loss, draw, win order with baseline rows and Starling columns. The matched array follows schedule(0,8), recording outcomes, ticks, change count and detector flag. The unrelated-class audit checks activation only.

## Gate selection and confirmation

The original timing gate won 97/112 on the selection screen versus 87 for SextantGRU. Cohort 0 (explore.json) gained 2.25 percentage points overall but regressed from a win to a loss in 96 games. Half-rate delivery accounted for 187/192 wins versus 106 for the pilot. The paired-circle detector fired in 4/560 unrelated games including three Skimmer games. We therefore froze an additional everyOther() gate using HaloAim's existing clock check. Any non-two-tick positive interval disables Starling for the rest of the game.

Cohort 1 confirms the gate on new starts against the same fixed opponents. The guard check adds half-rate delivery across all 46 other classes and 192 extra Skimmer games. The two component controls remove only one correction each. Where the full controller left the entire game unchanged, both controls inherit the same result since neither can introduce a new correction in that case.

```sh
node season7/starling/guard.js
node season7/starling/evaluate.js evaluate 1 8
node season7/starling/evaluate.js report 1
node season7/starling/ablate.js
```

Both reports include the same search and selection games in usage. Count these once. Load pilot.json's model via createStarling(model,side,base) with an instantiated SextantGRU.

## Confirmation results

SextantGRU recorded 1,239 wins, 296 losses and one draw. Starling recorded 1,311 wins and 225 losses. The paired score gain was **4.65 percentage points** (95% interval 3.39 to 5.92). There were 103 losses converted to wins, 31 wins converted to losses and one draw converted to a loss.

| Class | Seat 0 wins before → after | Seat 1 | Half-rate | Sampled |
|---|---|---|---|---|
| Hunter | 308 → 324 | 309 → 329 | 62 → 94 | 65 → 69 |
| Predator | 319 → 338 | 303 → 320 | 49 → 93 | 66 → 58 |

Each seat has 384 games per class. Each mode has 96. The gate recognizes a timing pattern shared by sampled and half-rate feeds. It also activated briefly in three short-delay games before a differing interval arrived. Other modes saw zero changes. Sampled Predator regressed. No unrelated activations occurred in 652 checks.

The movement-only control won 1,230 games and the aim-only control won 1,253. The full controller gained 5.27 points (4.30 to 6.25) over movement alone and 3.78 (2.73 to 4.82) over aim alone. This supports combining the corrections. It does not isolate online forecast weighting from other aiming changes.
