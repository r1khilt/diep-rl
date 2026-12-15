# Equinox

[Play Equinox](http://127.0.0.1:8090/) or [inspect the four-class study](http://127.0.0.1:8765/series7.html#equinox).
This [frozen bot](../../models/equinox.json) uses the same level-45 Spread Shot
build as Solstice, 0/2/3/7/7/7/7/0 in game order. It uses only rounded local
camera observations and the public map size. There is no runtime lookup of the
rival, seed, seat or channel settings.

[Solstice](../solstice/README.md) controls the opening. [HaloAim](../haloaim/README.md)
recognizes paired shots from their relative motion, with a timing guard to avoid
overriding the original forecast during steady half-rate updates. [SurgeTrap](../surge/README.md)
checks trap shapes and the accompanying shots. It can change movement against
Auto Trapper or correct firing direction against Gunner Trapper. The trap response
runs last. The component studies document which configurations were selected,
including the earlier movement policy that performed poorly.

## Did both changes help?

We chose four classes that had given Solstice trouble. Each row below uses
the same 384 fresh layouts in both seats, with 12 starts for each combination
of rival and delivery condition. Each win earns one point, each draw half.
The original study simulated 3,072 games.

| Components enabled | Score |
| --- | ---: |
| Solstice | 55.47% |
| HaloAim | 66.47% |
| SurgeTrap | 72.27% |
| Equinox with both | 83.27% |

The complete bot went 633–122–13 against 425–341–2 for Solstice.
Its gain of 27.80 percentage points had a paired 95% interval of
[24.80, 30.79]. On 12 further variants, three per class, Equinox went
1,955–330–19 and Solstice went 1,421–871–12. This second panel used
1,152 new starts in both seats, or 4,608 games across the two players.
Equinox gained 23.33 points [21.61, 25.02].

| Changed rivals | Solstice | Equinox |
| --- | ---: | ---: |
| Auto Trapper | 50.69% | 92.53% |
| Gunner Trapper | 65.28% | 87.15% |
| Predator | 56.42% | 74.65% |
| Hunter | 75.35% | 86.72% |
| Four-class mean | 61.94% | 85.26% |

The [second simulator](away.json) used four original rivals and eight more
variants. Each player faced 576 starts in both seats per camera setting.
Equinox scored 76.13% against 70.49% for Solstice, a gain of 5.64 points
[3.99, 7.34]. Almost all of the gain came from Auto Trapper. Hunter and
Predator had no net change. The two camera settings used the same layouts
and returned the same aggregate scores. Together they cost 4,608 games,
with only 576 independent starts. The rules, opponents and channel differ
from the primary studies.

All intervals resample complete paired starts within opponent and condition
4,000 times. They measure uncertainty about layouts for these specific rivals.
The modified rivals still share controller code with the originals. None of
these targeted results measure performance against every class or human players.
The sealed evaluation remains unused.

## Inference and a learned alternative

On [6,786 delivered frames](cost.json), eight timed passes after warmup gave
upper median local process CPU times of 20.93 μs for Solstice and 28.08 μs for
Equinox per frame. These measurements exclude setup, simulation and networking.
Hardware and concurrent workloads can change the numbers.

[Sidereal](sidereal.js) adds the frozen [CompassAim pilot](../compassaim/README.md)
to Equinox. On [15 modified rivals](sidereal.json) with separate starts it
scored 96.93% (3,683 wins, 79 losses, 78 draws) against 96.18% for Equinox
(3,652 wins, 105 losses, 83 draws). The gain was 0.74 points [0.33, 1.16]
across 1,920 layouts and 7,680 games. The largest change came against Twin.
Penta Shot dropped 0.78 points. The original CompassAim study found no clear
gain in its [second simulator](../compassaim/SIBLING.md). Keep this candidate
separate from the main release. On the [wider 43-class check](general.json),
Sidereal scored 89.06% (2,395–245–112) against Equinox at 88.88%
(2,393–253–106). The gain of 0.18 points [−0.18, 0.55] across 1,376
new layouts was inconclusive. Sidereal changed 42 outcomes across 2,752
matched games. Both players together used 5,504 simulations. The largest
class changes were gains against Booster and Triplet and a loss against Twin.

## Further comparisons

Three later primary studies repeat the comparison with Solstice on
different starts. These scores remain separate from the first panels.

| Opponents | Starts | Equinox | Solstice | Gain in points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| [43 Wild classes](field.json) | 2,752 | 87.92% | 85.40% | +2.52 [2.17, 2.88] |
| [12 more variants of the four targets](repeat.json) | 2,304 | 86.23% | 64.80% | +21.43 [20.17, 22.69] |
| [Four original targets under six extra conditions](harder.json) | 384 | 88.93% | 59.11% | +29.82 [26.89, 32.62] |

The 43-class group covers a much broader mix than the four selected
classes. The three panels used 21,760 additional games. The Orrery
dashboard builder checks every archive against its recipe.

## Reproduce

Run from `rikhil/` after [setup](../../README.md#setup). The test reconstructs
all scores from the archived packets, verifies model hashes and replays a
sample of games with the ordinary registry. The component links above contain
the training commands. The cost benchmark varies across runs.

```sh
S4_MAX_WORKERS=1 node --test --test-concurrency=1 test/equinox.test.js
npm run duel -- 1343000000 AutoTrapper standard 0 60 Equinox
```

To collect new results in a clean checkout, run the following. The away
command needs the sibling simulator. The recipe also writes separate inputs
for an all-class study, further variants and a timing stress test. Those
inputs do not enter the first four-class snapshot.

```sh
export S4_MAX_WORKERS=2
node season7/equinox/recipe.js
for panel in ablation changes field repeat harder
do
  node season7/polar/bench.js equinox-$panel runs/s7/equinox-$panel-in.json
done
node season7/equinox/report.js field repeat harder
node season7/equinox/away.js run
node season7/equinox/cost.js
node season7/equinox/publish.js
node season7/equinox/sidereal.js run
node season7/equinox/general.js run
```
