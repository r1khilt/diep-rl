# Lodestar

The original Facets policy wraps the Polar pilot in aim-only Glint and a camera detector. Its Meridian layer runs Adapt once, then uses Intercept to choose aim corrections. Lodestar replaces only that forecast step with Orbitals. Marginal runs the same network at action input zero for every candidate. Both retain the frozen Intercept prior, the same Adapt pilot, the rest of the Meridian inputs and the exact Drift → Squint → guarded Lens → Bastion → Facets chain. The new layer sees only the delivered frame, with launch timing inferred by Orbitals. No second Breakwater pilot is added.

## Motivation

Run `node season7/lodestar/subgroups.js` from rikhil with the original runs/s7/focus-medium.json available. This reads the 6,144-game historical comparison, validates the full schedule and produces three columns of percentage point differences with 95% paired bootstrap intervals. There are 96 independent layout seeds across four modes. Each draw resamples seeds within mode, preserving both seats and all opponents on the same seed.

| Focus population | Orbitals − Intercept | NoAction − Intercept | Orbitals − NoAction |
|---|---:|---:|---:|
| Overall | +4.39 | +3.58 | +0.81 |
| Standard | +5.34 | +5.60 | −0.26 |
| Physics | +2.99 | +7.42 | −4.43 |
| Arena | +8.07 | +1.82 | +6.25 |
| Open | +1.17 | −0.52 | +1.69 |

The overall action-conditioning interval spans −1.56 to +3.16 points. Arena favored conditioning (+1.82 to +10.81), but this exploratory subgroup was one of many comparisons. The four opponents Flow, Current, Shadow and Squall together showed exactly the same +3.26 point gain for both alternatives. No policy uses the layout or the opponent name to select a branch.

## Reproduce

```sh
node --test test/lodestar.test.js
node season7/lodestar/pilot.js
node season7/lodestar/report.js
node season7/lodestar/recipe.js
```

The pilot uses three local workers, two fresh starts per rival and timing condition, both seats, a 1,500-tick cap and six rivals. Each stored row contains result, duration, elapsed actor microseconds and camera calls. The full-rate comparison pools center, physics, arena and open. Half and jitter are timing controls. A gap detected after a long full-rate prefix cannot undo any earlier actions, so jitter equality is an empirical check. The half-rate channel calls both actors only on even ticks. Inference timings include all wrappers and exclude the physics engine.

The six generated runs/s7/lodestar-N-in.json inputs target polar/bench.js with tags lodestar-N. Each adds stock Facets, Shadow, Response, Squall, Spread and Factory and increases to 16 distinct starts per cell. After integrating the dispatch before Meridian and extending the bench seed and tag checks, run each shard using the corresponding N, e.g.

```sh
node season7/polar/bench.js lodestar-1 runs/s7/lodestar-1-in.json
node season7/lodestar/report.js large
```

The second command requires all six outputs. It checks each input digest and record against the expected schedule and writes runs/s7/lodestar-summary.json. The target is 41,472 games, including 27,648 full-rate games. The primary comparison is Lodestar versus stock Facets on full-rate layouts, with Marginal as the action-conditioning control. Intervals are exploratory, resampling starts within layout and keeping both seats together.

## Pilot evidence

The pilot completed 432 games and 300,635 ticks in 54.53 seconds. Results below cover 96 full-rate games per actor, paired over 48 starts.

| Actor | W/D/L | Points | µs/call |
|---|---:|---:|---:|
| Facets | 71/12/13 | 80.21% | 139.1 |
| Lodestar | 76/14/6 | 86.46% | 142.1 |
| Marginal | 65/19/12 | 77.60% | 135.6 |

Lodestar gained 6.25 percentage points versus stock (paired 95% interval −0.52 to +13.02). Marginal lost 2.60 points (−8.85 to +3.65). Neither difference is conclusive. Across the 24 half-rate and 24 jitter games per actor, both alternatives matched every stock result and duration. These controls are excluded from the full-rate score.

## Expanded comparison

The [six verified shards](large.json) cover 41,472 games and 28,944,859
ticks. The primary panel used 4,608 starts with both seats. Its four
full-rate settings contributed 9,216 games per policy.

| Policy | Wins | Losses | Draws | Score |
| --- | ---: | ---: | ---: | ---: |
| Facets | 6,159 | 1,126 | 1,931 | 77.31% |
| Marginal | 6,344 | 1,216 | 1,656 | 77.82% |
| Lodestar | 6,526 | 1,104 | 1,586 | 79.42% |

Lodestar gained 2.11 percentage points over Facets [1.43, 2.84].
Conditioning on the proposed action beat the same model with its action
input held at zero by 1.60 points [0.86, 2.37]. This second comparison
is exploratory. Both alternatives matched all Facets results and
durations in the half-rate and jitter controls. Flank, Overlord and
Factory had no net score changes on the primary panel. These gains
apply to the tested Facets pilot.

Run `node season7/lodestar/archive.js` to verify all six shards. Use
`node season7/lodestar/archive.js export` after the large report to
regenerate the archive from local results.
