# Contrast · comparing five choices from one camera state

**The pilot scored 68.33% on 30 new starts.** The fixed left pattern reached 65.83% and unmodified Ribbon reached 62.50%. Both paired intervals include zero. Only 33 examples trained the [small model](local.json), so this result needs independent confirmation.

## Full games

The [matched evaluation](results.json) used ten opponents, three modes and both seats. One distinct start per opponent and mode gave 60 games per actor. Each game ended at a knockout or 1,500 ticks. The 180 games took 210,942 ticks and 47.36 seconds with two CPU workers. Wins count one, draws half and losses zero.

| Actor | Wins | Losses | Draws | Score | Four held-out rivals |
|---|---:|---:|---:|---:|---:|
| Ribbon | 27 | 12 | 21 | 62.50% | 54.17% |
| Fixed left | 31 | 12 | 17 | 65.83% | 70.83% |
| Contrast | 33 | 11 | 16 | 68.33% | 68.75% |

Contrast gained 5.83 percentage points against Ribbon [−2.50, +14.17] and 2.50 points against fixed left [−6.67, +12.50]. Of Ribbon's 12 losses, five turned into wins and one into a draw. Three of Ribbon's 27 wins turned into losses. Intervals use 4,000 resamples of starts within mode, keeping both seats together. Opponent weights can vary across resamples. These estimates condition on one fitted model.

The learned head chose Ribbon 80 times, left 110, right zero, split twice and reverse split ten times. It intervened at 122 of 202 eligible decisions (60.40%) and changed aim on 1,827 of 69,904 delivered frames (2.61%) in 39 of 60 games. Fixed left intervened at all 207 of its eligible decisions and changed 4.52% of frames. Each actor's later decisions depend on the trajectory it created.

## Paired training

The [collector](shard.js) schedules one potential decision per seed, balancing both seat assignments across 60 consecutive seeds. A random earliest decision falls on ticks 96, 144, 192, 240 or 288. On this cadence the first confirmed opposing fan within 620 camera pixels is eligible. The search ends before tick 432. Missing or early-ending prefixes cost only one simulation. Successful prefixes replay from the start for each of four alternatives.

- A decision selects one of the five [Parallax patterns](../parallax/index.js). It can change aim for 16 ticks. Movement and firing always come from Ribbon. The next 32 ticks follow the same frozen policy in every branch, responding to the resulting state. A delayed or unrecognized view keeps the original action.
- With a closing speed of about 18 camera pixels per tick for a cruising round, the longest allowed trip from a muzzle roughly 60 pixels forward takes about 31 ticks against a stationary rival. This leaves time after the last release for most contacts. Retreats, altered trajectories and later consequences can exceed the horizon.
- Both ordered camera views and both earlier commands are checked at every replayed tick through the decision. Only our own command may differ at the fork. The decision vector and the two pre-action health readings must also match. Health stays in the external evaluator.
- The selector gets only the 32 signed geometry and pressure features supplied by the public camera tracker. It gets no health, opposing policy identity, seed, seat, mode or eventual outcome. The underlying Ribbon pilot retains its normal visible inputs. The training callback receives only this same camera vector.
- Each branch earns opposing HP loss minus own HP loss, divided by 16, plus one point for a knockout win or minus one for a loss. Subtracting the five-action mean at the same state removes common difficulty while retaining the observed pairwise differences. The [PyTorch head](train.py) models the residual after subtracting each action's mean advantage over the fitting set. It uses 24 tanh units, dropout and a smooth L1 loss. At export the conditional variation is shrunk by 40%, recentered and combined with the fitted per-action means. Scores sum to zero at each state. The winning alternative must exceed Ribbon by 0.05 units to take over. JavaScript and PyTorch scores agreed to within 0.00000006 on the pilot examples.

The [pilot records](paired.json) include all 180 attempts. The generator ran 456 simulations and checked 75,924 pairs of prefix frames. That took 159,036 ticks and 39.74 seconds with two workers. Of 69 matched states, 68 had a return spread greater than 0.05. Each outcome tuple records the return, terminal result and elapsed ticks after the fork.

Kestrel, Cover, Duelist, Helm, Echo and Sparrow provided the fitting opponents. A seeded random fifth of their matched starts was withheld. All observations against Breach, Shadow, Pulse and Surge were also withheld. The second holdout still shares mechanisms and the same tank class with other pilots. Fixed left had the best mean return among the five options on the fitting set.

| Paired states | Count | Intervention rate | Mean gain over Ribbon | Mean gain over fixed left |
|---|---:|---:|---:|---:|
| Fit | 33 | 54.55% | +0.395 | +0.319 |
| Fresh starts, same rivals | 8 | 50.00% | −0.470 | +0.024 |
| Held-out rivals | 28 | 42.86% | +0.066 | +0.076 |

The last table measures one 48-tick intervention in units of local return. The earlier table measures wins, draws and losses when the policy can intervene repeatedly. The fresh-start discrepancy illustrates how little information the pilot provides about generalization.

## Reproduce

Run from `rikhil/` with simulator dependencies and a CPU environment containing PyTorch.

```sh
node season7/contrast/config.js
S4_MAX_WORKERS=2 node season7/contrast/shard.js contrast-pilot runs/s7/contrast-in.json 0 180
runs/s7/torch-env/bin/python -B season7/contrast/train.py runs/s7/contrast-fit.json runs/s7/contrast-pilot.json
S4_MAX_WORKERS=2 node season7/contrast/evaluate.js contrast-probe runs/s7/contrast-fit.json 972000000 1
node --test test/contrast.test.js
```

The trainer also accepts the bundled `season7/contrast/paired.json` directly or multiple disjoint shards. Shard offsets range from zero to just under two million relative to 970,000,000. Validation reserves 972,000,000 through 973,999,999. The evaluation accepts `-` instead of a fitted file to run the exact saved model and fixed control. Its repetition count multiplies 30 matched starts per actor. Use distinct fresh start ranges when confirming selected models.

## Independent check of the small model

The [larger replication](independent.json) froze the same 33-example
head and used 600 new starts across the same ten opponents and three
layouts. Both seats played to 1,500 ticks maximum. The 3,600 simulations
ran for 4,141,970 ticks.

| Actor | Wins | Losses | Draws | Points | Four excluded rivals |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ribbon | 534 | 253 | 413 | 61.71% | 61.67% |
| Fixed left | 566 | 229 | 405 | 64.04% | 63.96% |
| Contrast | 547 | 236 | 417 | 62.96% | 62.81% |

Contrast gained 1.25 points over Ribbon [−1.04, 3.33] and trailed the
constant by 1.08 points [−3.13, 1.08]. The initial lead over fixed left
did not replicate. Both comparisons remain uncertain. A larger training
set needs its own evaluation on new starts.

```sh
S4_MAX_WORKERS=4 node season7/contrast/evaluate.js contrast-independent - 973100000 20
node season7/contrast/replicate.js
```
