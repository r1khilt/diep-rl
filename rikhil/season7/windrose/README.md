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

## Larger comparisons

The four rows use disjoint starts and the same frozen Windrose and Orrery.
Each game ends on knockout or at 1,500 ticks. Each class has equal weight
and draws earn half a point. Intervals resample pairs of seats as above.

| Panel | Games per bot | Windrose W/L/D | Windrose | Orrery | Change in pp [95%] |
| --- | ---: | ---: | ---: | ---: | ---: |
| [First](short.json) · 48 classes | 3,072 | 2,824/196/52 | 92.77% | 90.76% | +2.02 [1.60, 2.44] |
| [Expanded](full.json) · 48 classes | 16,128 | 14,774/1,026/328 | 92.62% | 90.26% | +2.36 [2.18, 2.54] |
| [Changed](variants.json) · 36 pilots in 12 target classes | 9,072 | 8,449/399/224 | 94.37% | 87.59% | +6.77 [6.38, 7.17] |
| [Alternate](novel.json) · 48 simpler pilots | 13,440 | 12,702/419/319 | 95.70% | 95.51% | +0.19 [0.11, 0.27] |

The expanded comparison covers all 14 conditions with 12 new starts per
class and condition. Windrose turned 282 prior losses into wins while
47 prior wins became losses. The 13 target classes improved by 8.64
points and the other 35 by 0.03 points [−0.02, 0.07]. The three lowest
scores were 52.38% against Spread Shot, 73.36% against Triplet and
75.00% against Factory. Spread Shot alone accounted for 129 losses.
The burst condition accounted for 225 across all classes. The result
on simpler alternate pilots shows how strongly the gain depends on
the opposing tactics. See the [matched counts](../../dashboard/s7-windrose.json).

### Mirrors and the scaled GRU

In [3,024 games per policy](mirror.json) against nine Spread Shot
opponents, Windrose won 1,663, lost 899 and drew 462. Its score of
62.63% was 2.79 points above Orrery [1.93, 3.64]. The 52.38% score in the
expanded test is against one particular opponent. The larger roster
contains a mix of earlier and stronger policies.

A [three-way comparison](mixed.json) across all 48 classes held the
responses fixed and replaced only the tactical network. On the same
10,752 games per policy, Renewal scored 92.80%, Windrose 92.69% and
Orrery 90.36%. Renewal changed 94 outcomes relative to Windrose. Its
advantage of 0.12 points [−0.04, 0.28] remains uncertain.

### Second simulator

On [1,056 fresh starts](away.json) each bot faced 24 changed pilots
plus nine Spread Shot rivals. Both cameras replayed every layout in both
seats with a 2,250-tick limit. Windrose went 1,800/300/12 and Orrery
went 1,777/321/14 per camera. Giving each of the 13 classes equal weight
yields 90.84% versus 89.10%, a gain of 1.74 points [0.69, 2.75].
Weighting all 33 rivals equally gives 85.51% versus 84.47%, a gain of
1.04 points [0.17, 1.87]. This second figure gives nine times as much
weight to Spread Shot as a single rival.

Changing from native to settled camera timing changed 126 Windrose
completion records and 125 Orrery records. All win, loss and draw
outcomes stayed the same. The two cameras are paired sensitivity tests.
The [breakdown](../../dashboard/s7-windrose-away.json) reports each
without pooling their observations. No human or public server games
enter this comparison.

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
node season7/windrose/report.js short full variants novel mixed mirror
node season7/windrose/away.js publish
# Regenerate the transfer duels with the sibling simulator installed
S4_MAX_WORKERS=1 node season7/windrose/away.js run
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
