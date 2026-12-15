# Windrose

This experimental Spread Shot policy combines several local improvements to
[Orrery](../orrery/README.md). The level-45 stat allocation is unchanged.
The outside controller sees the same public camera frame as the pilot.
The wrapper order matters. A recognized full-rate mirror hands control
to Orbitals. Otherwise these specialists can modify a running pilot.
In order from the innermost correction to the outermost they are

| Layer | Intended evidence | Validation before combining |
| --- | --- | --- |
| [Switchback](../switchback/README.md) | Regular streams | +4.58 points against Twin and Triplet |
| [Updraft](../updraft/README.md) | Paired rear launches | 1,533 wins in 1,536 games against Booster and Tri-Angle |
| [Trellis](../trellis/README.md) | Traps during delivery gaps | +5.39 points against 30 changed opponents |
| [Starling](../starling/README.md) | Paired circles in every-other-tick views | +4.65 points against Hunter and Predator |
| [PrismArc](../prismarc/README.md) | Multi-angle fans in regular views | +3.78 points against eight Spread Shot pilots |

These results use different baselines and opponents and cannot be added
together. In particular Starling lost eight wins in 96 sampled Predator
games. PrismArc had no advantage on the four disrupted modes it tested.
Trellis can also affect Tri-Trapper when the first triple release was
missed. A new full-field comparison tests the integrated policy.
Renewal swaps just the old tactical network for the scaled GRU.

## Reproduce

From rikhil with the [standard setup](../../README.md#setup), list the
schedules and run the smoke panel. Use a clean working directory to avoid
overwriting or confusing experiment outputs.

```sh
node season7/windrose/recipe.js show
S4_MAX_WORKERS=1 node season7/windrose/recipe.js run smoke
node season7/windrose/specialists.js
node --test --test-concurrency=1 test/windrose.test.js test/trellis.test.js test/starling.test.js test/prismarc.test.js
```

For a local scaling run replace smoke with short, full, variants, novel,
mixed or mirror. Each uses a separate block of starts and both seats.
The full and short panels use the same trained 48-class field and
different starts. Novel tests the simpler alternative pilots. Variants
uses 36 mutated specialists from the 12 non-mirror target classes. Mixed
includes Renewal. Mirror uses nine Spread Shot rivals.

The [Capstan recipe](../capstan/recipe.js) first combines Switchback and
Updraft. To examine their interactions without the other layers, run
`S4_MAX_WORKERS=1 node season7/capstan/run.js run isolate`.
Its timing, scale, stress, cross and field panels probe the two corrections
and the scaled tactical selector separately and together.

To generate a portable package for one Windrose panel, run
`node season7/windrose/recipe.js pack 96 full` using an unused number.
Use `python3 -B season7/cloud/launch.py plan96.json --check` for offline
validation. The [cloud guide](../cloud/README.md) details paid execution.
Use `node season7/windrose/recipe.js save full` on a recovered output.
The archive command validates model hash, match counts, health, ticks
and timeouts against the intended panel before publishing.

## Accounting

The two independent selector searches and verification consumed 15,176
simulations and 5,913,873 ticks. The itemized [ledger](work.json) counts
the same Starling training games just once across the two reports.
Component controls count only simulations that were actually played.
[specialists.json](specialists.json) carries paired PrismArc outcomes
and the exploratory screen summaries. To regenerate it, follow both
specialists' training instructions and run
`node season7/windrose/specialists.js export`. This confirms the
recomputed measurements before replacing the compact evidence.
