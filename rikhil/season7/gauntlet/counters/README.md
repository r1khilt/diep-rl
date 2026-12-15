# Veer · Factory challenger

[Veer](veer.json) uses [Balanced Quay](../../quay/README.md)'s camera controller and 5/7/7/7/7/0/0/0 build in server stat order. Minions aim farther ahead and brake less as they converge on two flanks. Veer narrows the acceptable miss distance and gives aim more weight between volleys. The settings stay fixed throughout a duel.

## Search and matched check

The [800 recorded games](results.json) use a 1,500-tick cap and five equally weighted conditions in the primary simulator. Each stage has a separate seed range. The pilot search used only Tidal.

| Stage | Factory policies | Starts per condition | Opponents | Games |
| --- | ---: | ---: | --- | ---: |
| Screen | 12 | 1 | Tidal | 120 |
| Selection | 11 | 4 | Tidal | 440 |
| Check | 2 | 6 | Tidal and Pulse | 240 |

Braid led the first screen at 6–4. We carried forward Braid, Veer, Sweep and Quay alongside seven variants of Braid. On the selection starts, Veer led with 16 wins in 40 games. Braid won seven. We then froze Veer and checked it alongside Balanced Quay on 30 fresh starts with both seats and opponents kept together.

| Factory policy | vs Tidal, W–L–D | vs Pulse, W–L–D | Combined score |
| --- | ---: | ---: | ---: |
| Balanced Quay | 23–37–0 | 29–31–0 | 43.33% |
| Veer | 25–35–0 | 32–27–1 | 47.92% |

A draw earns half a point. The paired difference was **+4.58 percentage points**, with a 95% interval of −2.92 to +12.50 points from 4,000 [resamples](../../stats.js) of whole starts within each condition. Veer remains an underdog against Tidal. The comparison leaves its advantage over Balanced Quay uncertain. Pulse was excluded from this search, though both rivals use closely related Spread Shot controllers. These trials are separate from the Gauntlet scorecard.

## Reproduction

Run from `rikhil/`. The first command verifies the published outcomes and recomputes the paired interval without simulating games. The remaining commands rerun the three stages in order and compare each outcome and total tick count against the archive. Reruns write to `runs/s7/`.

```sh
node season7/gauntlet/counters/search.js report
node season7/gauntlet/counters/search.js screen
node season7/gauntlet/counters/search.js select
node season7/gauntlet/counters/search.js check
node season7/gauntlet/counters/search.js report replay
```

Each result array is ordered by condition, start and physical seat. The five conditions are standard, arena, open, lag and physics. Start IDs begin at the stage seed plus 10,000 times the zero-based condition index and increase by one per start. Both seats use the same start ID. Values of 1, 0 and −1 encode a Factory win, draw and loss.
