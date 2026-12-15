# Striker

Striker plays a level 45 Spread Shot in the offline duel simulator. It fixes
reload at 7, watches the first friendly projectiles to estimate the firing
schedule, then directs one barrel from each pair toward a predicted target.
It switches to the nearest visible incoming drone within a configurable
distance. It scores eight movement directions and coasting against predicted
projectile paths. Each controller receives its own rounded camera frames
and the public arena size.

## Reproduce the evaluation

Run these commands from `rikhil/`.

```sh
node --test test/striker.test.js
node season7/striker/challenge.js - - striker-public
S4_MAX_WORKERS=4 node season7/cross.js striker-public-out runs/s7/striker-public.json 306000000 3 1500
```

This compares Sieve, Lake and Seal against Pioneer, Prism, Orbit and Tempo.
The evaluator swaps seats on each start and tests standard, lag, physics,
arena and open conditions. Three starts per condition give 120 games per
candidate. The cap is 1,500 ticks. A draw earns half a point.

If a local Series 7 mix-in roster is available, the following expands the
drone opponents to talonG, Wcurl19 and Pcurl19o.

```sh
node season7/striker/challenge.js runs/s7/mix-in.json - striker-check
S4_MAX_WORKERS=4 node season7/cross.js striker-check-out runs/s7/striker-check.json 305000000 4 1500
```

## Train a population

```sh
S4_MAX_WORKERS=4 node season7/striker/train.js striker-smoke 307000000 2 6 2 - 450 60
node season7/striker/challenge.js - runs/s7/striker-smoke.json striker-compare
S4_MAX_WORKERS=4 node season7/cross.js striker-score runs/s7/striker-compare.json 308000000 3 1500
```

Training arguments are output stem, seed, generation count, population,
paired starts per candidate, input file or `-`, tick cap and time budget
in seconds. A running generation completes before the time check. The
output in `runs/s7/` includes the last winner, elites, periodic winners,
game and tick counts and scores. An optional input can include
`players` and `bench` maps, a `focus` list of opponent names, a
`conditions` list and an `initial` array of Striker policies.

Within a generation each candidate sees the same matches. A shortlist
gets twice as many fresh paired starts. Generation scores include
remaining health and a draw penalty. Use the separate cross-match
evaluation for win, loss and draw counts. The search tunes controller
settings and stat allocations by mutation and crossover.

## Local benchmark

Each cell reports wins, losses and draws in that order. These were
development comparisons. Shared starts make the policies comparable
and paired seats count as two games per start.

| Profile | talonG | Wcurl19 | Pcurl19o | Prism | Orbit | Tempo | Mixed total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sieve | 38/0/2 | 33/1/6 | 37/0/3 | 11/4/25 | 40/0/0 | 16/2/22 | 175/7/58 |
| Lake | 37/0/3 | 37/0/3 | 38/0/2 | 12/2/26 | 38/2/0 | 14/2/24 | 176/6/58 |
| Seal | 36/1/3 | 34/0/6 | 36/0/4 | 11/4/25 | 40/0/0 | 16/2/22 | 173/7/60 |

All three profiles often timed out against Prism and Tempo. Lake had
the most wins in the mixed group, by one game over Sieve. The sample
does not establish a reliable difference between those two.

On a second set of starts against the four tracked models, the
ordering changed. These results use the first evaluation command.

| Profile | Pioneer | Prism | Orbit | Tempo | Total |
| --- | --- | --- | --- | --- | --- |
| Sieve | 28/0/2 | 10/2/18 | 30/0/0 | 14/1/15 | 82/3/35 |
| Lake | 29/0/1 | 11/1/18 | 27/3/0 | 11/1/18 | 78/5/37 |
| Seal | 30/0/0 | 10/2/18 | 30/0/0 | 14/1/15 | 84/3/33 |

## Optional Breaker profiles

Set `striker.breaker` to `{}` to close on sight of a square Factory body.
The controller stays close to the Factory while its minions orbit outside.
Bolt uses Sieve with this option. Breach uses Lake. Both keep their original
stats. An optional `striker.breaker.volley` patch applies under sustained
gunfire, subject to the elapsed time, visible range and own health gates
in `breaker.js`. The existing profiles do not enable either option.

The larger Sparrow trial identified Bastion, Forge and Factory as the
biggest weakness, with 325 losses in 480 games against them. A separate
small development run of the Factory response gave Bolt 101 wins and 19
losses and Breach 99 wins and 21 losses across the five conditions. These
were different starts from the original trial. To reproduce the new run
with the local field roster, compare the first two entries.

```sh
node season7/striker/challenge.js
node season7/striker/configure.js runs/s7/elite-in.json factory striker-breach-train
S4_MAX_WORKERS=3 node season7/cross.js striker-breach-eval runs/s7/striker-breach-train.json 309020000 4 1500
```

Use `-` in place of the field roster for a smaller tracked-model league.
The following commands tune only the Factory or gunfire response. Each
mutation keeps its parent's class, stats and other controller settings.
Choose `both` in place of `volley` to evolve both profiles.

```sh
node season7/striker/challenge.js
node season7/striker/configure.js - factory striker-breach-train
node season7/striker/configure.js - volley striker-volley-train
S4_MAX_WORKERS=3 node season7/striker/train.js striker-breach-fit 309040000 2 5 2 runs/s7/striker-breach-train.json 550 35
S4_MAX_WORKERS=3 node season7/striker/train.js striker-volley-fit 309050000 2 8 2 runs/s7/striker-volley-train.json 1500 120
```

The volley search needs a tick cap above the activation time of the
late pressure profile. Its draw penalty applies only to training scores.

One small follow-up compared the generated `dance` and Bolt profiles on
the same three paired starts in standard and arena conditions against
Prism, Sparrow and Tempo. The seed was 309060000 and the cap was 1,500
ticks. Dance won 13, lost 6 and drew 17. Bolt won 7, lost 4 and drew 25.
This is preliminary evidence for testing late pressure on a larger field.
