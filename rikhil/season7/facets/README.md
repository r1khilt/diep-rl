# Facets

A camera-only selector for Polar and Solstice. The panel calls Solstice
“Glint” and checks weight parity in the tests. The preliminary screen
included an Octo Tank jump from 36 to 64 wins out of 64. This motivated
a second trigger alongside the fast single projectile cue for snipers.

Call `createFacets(weights, side, base)` once per seat per episode.
Use the exported Facets weights from panel.js for reproduction. Construct
base with both facets and glint removed. The wrapper constructs Glint
itself and shares a single Polar command with it on each live tick.
Until a cue fires, return Polar's command. Latch Solstice on a single
shot consistent with a sniper muzzle distance or speed, or a cross of
opposing projectile pairs. Earlier dense fire vetoes the single cue.
These cues can misclassify other builds or miss shots between frames.
Glint runs even when vetoed, so there is no inference saving.

From rikhil/ run

```sh
S4_MAX_WORKERS=3 node season7/facets/panel.js facets-screen 1400000000 4 OctoTank,AutoGunner,Auto5,Auto3,Triplet,Booster,TripleTwin
S4_MAX_WORKERS=3 node season7/facets/panel.js facets-retest 1406000000 6 Ranger,Assassin,Booster,Triplet,OctoTank Facets,Glint,Polar
node --test test/facets.test.js
```

Compare runs/s7/facets-*.json with the compact files here, ignoring
wall time. Each task uses consecutive seeds, both seats per seed, in
seat order 0 then 1. Outcomes are +1, 0, −1 for win, draw, loss.
These are exploratory first-wave training matches at 1,500 ticks with
eight conditions. Six starts per condition limit precision.

## Retest wins / losses / draws

| Opponent | Facets | Solstice | Polar |
|---|---|---|---|
| Ranger | 91/5/0 | 93/3/0 | 50/46/0 |
| Assassin | 91/5/0 | 93/3/0 | 67/29/0 |
| Booster | 83/13/0 | 78/18/0 | 83/13/0 |
| Triplet | 47/11/38 | 42/10/44 | 47/11/38 |
| Octo Tank | 94/2/0 | 94/2/0 | 55/41/0 |
| Total | 406/36/38 | 400/36/44 | 302/140/38 |

With half credit for draws, the paired score difference versus Solstice
was +0.625 percentage points (drift/report.js bootstrap interval −1.25
to +2.40). The overall advantage remains uncertain. The two compact
files account for 896 + 1,440 unique games and 413,629 + 607,849 ticks.
Interrupted work without complete records is excluded.
