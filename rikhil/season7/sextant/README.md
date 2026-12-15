# Sextant

Sextant chooses one of seven tactics from a shared camera history. The
[small policy](../../models/sextant.json) estimates the mean value of each
tactic within four observable patterns. [Sextant GRU](../../models/sextantgru.json)
learns which tactic to use from the motion and visible objects in the last
eight frames. Both begin each duel with [Equinox](../equinox/README.md)
and keep its legal level-45 Spread Shot build. They can be played in the
[local arena](http://127.0.0.1:8090/) or compared on the
[dashboard](http://127.0.0.1:8765/series7.html#sextant).

## How the learning works

[The detector](sense.js) watches the size, shape, cadence and movement of
hostile objects in delivered frames. It waits for a heavy round, a spinning
pattern, a rapid stream or a pair of narrow streams. No identity, build
label, time since server start, simulator state or network settings enter
the decision. The same pilot runs on every prefix. It can be overridden
only after 16 observed ticks, with at least four usable frames and a recent
sighting of the other tank. On the [43-opponent detector check](guard.json),
it triggered on 222 of 224 targeted games and none of 1,152 other games.
This is a finite test on the first-wave roster with a 460-tick limit.

[The collector](games.js) plays out the frozen pilot, then restarts from
the identical seed and seat to play each of six other continuations. It
verifies that all of them reached the same rounded decision history. When
the detector never activates, all choices have identical outcomes and only
one game is simulated. The seven tactics in [options.js](options.js) are
the pilot, two changes to the aim forecast, and four movement/aim policies
that vary closing pressure, lateral motion and response to nearby hazards.
One decision lasts until the game ends. This is a full-information
contextual bandit over tactics. It does not learn every tick of control.

Training uses a win as one point, a draw as half and a loss as zero.
For the neural networks the target for each tactic is its score minus
the average across the seven tactics on the same start and seat. No health
reward is added. Counterfactual labels are unavailable to the live bot.
The attention branch projects each variable-length set of visible threats
into 24 features per object. A query derived from motion and position
weights up to ten objects per frame. The pooled vector adds a residual to
the scalar projection. A GRU integrates up to eight frames and adds its
hidden state to the last frame embedding. This is ordinary residual
addition, distinct from attention over network depth.

## Pilot and ablations

The pilot used 8,892 physical simulations and 3,334,926 ticks. For each
of seven classes we trained on the original Wild opponent and one variant
and reserved a different variant for development. All modes and both seats
are present in each split. Of 896 training games before the alternative
continuations, 882 reached a decision. All seven selectors used the same
outcomes. Each neural score uses two initializations, 24 epochs, identical
batches and held-out starts. Development picked the small table. We retained
the full recurrent network for a preselected architecture comparison.

| Selector | Score on 448 development cases |
| --- | ---: |
| Equinox | 81.92% |
| Pattern table | 91.41% |
| Scalar inputs, last frame | 90.07% |
| Mean pooling, last frame | 89.40% |
| Attention, last frame | 89.29% |
| Scalar inputs with GRU | 89.17% |
| Mean pooling with GRU | 89.62% |
| Attention with GRU | 89.51% |

The [decision records](returns.json) include the terminal outcomes and
durations for each action and the quantized histories of all development
cases. The [frozen networks](pilot.json) include the training recipe,
data digests and three inference fixtures. The exporter checks that every
development action agrees between PyTorch and the runtime. The tests
reconstruct the table and recompute all development scores from those
recorded decisions.

## Independent comparisons

Each match starts both players from the same layout and repeats with seats
swapped. The control and both selectors face identical layouts. The
paired 95% intervals resample whole starts 4,000 times within each rival
and condition. Scores weight classes equally. The intervals cover layout
variation on a fixed roster. The pilots and Wild variants share source
code, so individual results can differ substantially against new strategies.
These are offline development studies. No sealed evaluation results or
human duels enter them.

On the [14 changed rivals](fresh.json) panel each player had 1,792 games
on 896 new layouts over eight conditions. This used 5,376 simulations.
The largest gains came against Sprayer and Auto Gunner. The table lost
7.03 points against Rocketeer. GRU lost 0.39 points there.

| Bot | Wins | Losses | Draws | Score | Gain over Equinox, points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Equinox | 1,459 | 252 | 81 | 83.68% | Reference |
| Sextant | 1,628 | 148 | 16 | 91.29% | +7.62 [6.14, 9.07] |
| Sextant GRU | 1,638 | 140 | 14 | 91.80% | +8.12 [6.78, 9.54] |

GRU gained 0.50 points over the table [−0.53, 1.53]. This sample does
not establish a winner between the two.

The [Auto Gunner stress test](counter.json) included the original Wild
opponent and [Outlier](../outlier/README.md), an independently evolved
stat variation of that same controller. It uses four no-latency conditions.
Across 256 fresh starts in both seats, Equinox scored 11.52% (54–448–10),
Sextant 98.83% (506–6–0) and GRU 97.56% (499–12–1). Sextant gained
87.30 points [84.28, 90.14]. The shared movement code and restricted timing
conditions limit this result to that matchup. The Auto Gunner improvement
was smaller on the 14-rival panel.

[Replays](http://127.0.0.1:8765/series7.html#replays) show the first Auto
Gunner opening and a deliberately chosen Rocketeer failure. Switch bots to
keep the same simulated time up to the end of the shorter game. The examples
illustrate mechanics and are excluded from the simulation totals.

### What failed on the full field

The [48-class panel](full.json) ran 13,824 games on 2,304 starts. Each
class contributed one rival, with 43 evolved Wild policies, four fixed
openings and Equinox playing Spread Shot. The table scored 88.43%
(3,997 wins, 455 losses, 156 draws). GRU scored 88.32% (3,993 wins,
461 losses, 154 draws). Equinox scored 86.99%. Their paired gains over
Equinox were 1.44 [1.03, 1.83] and 1.33 [0.93, 1.74] points respectively.

**Both selectors failed against Equinox in the mirror.** The table went
6–90 and GRU went 9–87. Equinox playing itself went 35–35–26. For both
selectors, 188 games outside the seven target classes changed result or
duration. The changes were confined to Spread Shot and Gunner, two classes
absent from the original 43-class detector audit. Gunner improved. Spread
Shot exposed a failure to distinguish a fan from two narrow streams. The
7-class improvement does not generalize to every player.

On the [second simulator](away.json) we used 15 rival policies, two seats,
600 starts and both camera initializations. The [extra GRU arm](away-gru.json)
was added after the other runs. On native cameras the table scored 93.47%,
GRU 93.42% and Equinox 91.70%. Both paired intervals include zero. With
the camera settled before play, the table scored 93.51%, GRU 93.33% and
Equinox 91.52%. The respective gains were 1.99 [0.13, 3.85] and
1.82 [0.12, 3.54] points. Neither camera test establishes a winner between
the selectors. This panel did not include Spread Shot.

The [dashboard data](../../dashboard/s7-sextant.json) covers 38,204 games
and 14,834,801 ticks including training, the detector check and all five
comparisons. The tests reproduce those results directly from the archives.

## Runtime

[Timing](cost.json) used the same 11,152 delivered frames from 48 Equinox
trajectories in nine rotated passes after warmup. Median process CPU time
per frame was 28.84 μs for Equinox, 33.22 μs for Sextant and 34.85 μs for
GRU. The recurrent inference runs once per eligible duel. These averages
include camera processing and exclude construction, simulation and networking.
Hardware and concurrent workloads affect these measurements.

## Reproduction

Run from `rikhil/` with the [project setup](../../README.md#setup) and
Node 26.5.0. Training also needs Python with PyTorch and NumPy. The recorded
fit used PyTorch 2.15.0 on CPU. Gameplay and the archive tests need only
Node and the project dependencies. Run in a fresh checkout to avoid
replacing a previous experiment. A collector accepts only a matching
unfinished prefix.

```sh
export S4_MAX_WORKERS=2
node --test --test-concurrency=1 test/sextant.test.js
npm run duel -- 1513100000 AutoGunner standard 0 60 SextantGRU
node season7/sextant/recipe.js guard pilot
for stage in guard pilot
do
  node season7/sextant/shard.js sextant-$stage-0 runs/s7/sextant-$stage-0-in.json
done
node season7/sextant/data.js guard pilot
python3 -B season7/sextant/fit.py pilot
node season7/sextant/freeze.js pilot
node season7/sextant/archive.js freeze
for panel in counter fresh full
do
  node season7/sextant/panel.js $panel run
done
node season7/sextant/away.js run
node season7/sextant/away.js gru
node season7/sextant/cost.js
node season7/sextant/archive.js
node season7/sextant/replays.js
```

The two away commands use the sibling simulator. The second command only
simulates the additional arm. It checks every recorded start hash against
both earlier players. The camera variants share starts.

### Larger run

The independent scaled recipe uses 63 training policies, 28 disjoint
development policies and eight conditions. It schedules 24,192 training
and 3,584 development prefixes across 12 and two shards. Each shard sees
every condition and every opponent. The [training archive](scale-train.json)
has 160,932 games. The [development archive](scale-dev.json) has 24,752.
The 1,458 cases with no opportunity to switch consumed one simulation
each. The 26,318 other cases each used seven. Total cost was 185,684
games and 68,288,870 ticks.

### What did additional data buy?

The [large fit](scale.json) used 18 passes, minibatches of 256 and three
independent initializations per neural architecture. All models used
the same simulated outcomes. The small table selected the same actions
as before. The recurrent models integrate up to eight frames. The rest
use the last frame only. The frozen controls below used the same
recorded histories. These histories precede Orrery's new mirror filter.

| Selector | Development score | Median CPU, µs | p95 elapsed, µs |
| --- | ---: | ---: | ---: |
| Earlier attention GRU | 90.83% | 191.93 | 283.25 |
| Pattern table | 89.36% | 0.41 | 0.58 |
| Motion only | 90.71% | 4.61 | 5.38 |
| Mean of visible objects | 91.04% | 18.11 | 32.92 |
| Attention over objects | 90.65% | 21.58 | 38.17 |
| Motion plus GRU | 90.63% | 193.67 | 255.75 |
| Mean of objects plus GRU | 91.63% | 276.36 | 394.62 |
| Attention plus GRU | 91.69% | 291.84 | 424.79 |

The highest score was 3,267 wins, 279 losses and 38 draws against the
same 28 development policies in both seats. Attention with memory
beat the earlier GRU by 0.85 points [0.11, 1.60] and the table by
2.33 points [1.53, 3.10]. Compared with mean pooling plus memory,
it changed 515 decisions and gained just two net points across
3,584 games, or 0.06 percentage points [−0.24, 0.36]. These intervals
resample the 1,792 start pairs within rival and condition. Selection
used this panel, so gains here may be optimistic. The 97.80% attainable
by picking the best recorded continuation after the fact is an upper
bound that uses future information.

[Selector timing](latency.json) uses the same 3,528 actionable histories
for all eight policies with a warmup and seven rotations. The CPU column
is the median of whole-pass averages. The p95 column measures individual
elapsed times. These are once-per-duel decisions. The wall-clock figure
does not include the simulator, sensor or ongoing pilot.

### Reproduce the larger run

```sh
node season7/sextant/recipe.js train dev
for stage in train dev
do
  for cfg in runs/s7/sextant-$stage-*-in.json
  do
    name=$(basename "$cfg" -in.json)
    S4_MAX_WORKERS=2 node season7/sextant/shard.js "$name" "$cfg"
  done
done
node season7/sextant/data.js train dev
python3 -B season7/sextant/fit.py scale
node season7/sextant/freeze.js scale
node season7/sextant/scaled.js archive
node season7/sextant/latency.js
node season7/sextant/scaled.js publish
node --test test/sextant-scale.test.js
```

For distributed collection use [cloud.js](cloud.js) instead of the local
collector for the assigned parts. For example, to prepare three inputs
and check their package offline on an unused plan number, run the following.
The [cloud guide](../cloud/README.md) explains paid launches and recovery.

```sh
node season7/sextant/cloud.js train 0,1,2 63
python3 -B season7/cloud/launch.py plan63.json --check
```
