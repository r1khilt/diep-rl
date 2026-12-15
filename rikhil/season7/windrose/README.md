# Windrose

The [playable Spread Shot policy](../../models/windrose.json) combines several local improvements to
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

## Matched comparison

The [first integrated comparison](short.json) used one fixed pilot per
class, eight delivery and layout settings, four starts per cell and both
seats. Each controller played 3,072 games. The 1,536 starts are fresh.
The rival policies are familiar from development.

| Policy | Wins | Losses | Draws | Score |
| --- | ---: | ---: | ---: | ---: |
| Windrose | 2,824 | 196 | 52 | 92.77% |
| Orrery | 2,734 | 230 | 108 | 90.76% |

Windrose converted 53 losses and 50 draws to wins. Ten wins became
losses. The paired advantage was **2.02 percentage points** [1.60,
2.44] with half credit for draws. We resampled starts 4,000 times
within each opponent and condition, keeping the two seats together.
The interval measures uncertainty over starts in this fixed panel.
It does not describe performance against unseen humans.

The 13 intended classes, including Spread Shot, improved by 7.45 points.
The remaining classes had zero net change, though two outcomes changed.
Windrose won all 256 games against Booster, Tri-Angle, Trapper and
Overtrapper. Against Triplet it won 39 games instead of 28 but lost
15 instead of seven. Spread Shot accounted for the most losses at 27.
The burst condition alone accounted for 79 of 196 losses. See the
[interactive breakdown](http://127.0.0.1:8765/series7.html#windrose).

### Runtime

On [12,370 shared camera frames](cost.json) across 64 streams generated
by Orrery, median CPU time per frame was 49.30 µs for Orrery, 57.92 µs for
Windrose and 58.87 µs for Renewal. Windrose took a median 36.88 µs of wall
time and 157.00 µs at the 95th percentile. The test rotates execution order
over nine measured passes and excludes initialization and simulation.
The measurements depend on local load.

## Reproduce

From rikhil with the [standard setup](../../README.md#setup), list the
schedules and run the smoke panel. Use a clean working directory to avoid
overwriting or confusing experiment outputs.

```sh
npm run duel -- 1711310000 Hunter standard 0 60 Windrose
node season7/windrose/recipe.js show
S4_MAX_WORKERS=1 node season7/windrose/recipe.js run short
node season7/windrose/report.js short
node season7/windrose/cost.js
S4_MAX_WORKERS=1 node season7/windrose/recipe.js run smoke
node season7/windrose/specialists.js
node --test --test-concurrency=1 test/windrose.test.js test/trellis.test.js test/starling.test.js test/prismarc.test.js
```

For a local scaling run replace smoke with full, variants, novel,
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
