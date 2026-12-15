# PrismArc

This experiment asks whether a specialist should take over from Orrery in Spread Shot mirrors. It uses the Orrery weights exported by season7/orrery/repair.js and the existing local simulator. Both pilots use the same level-45 stat allocation.

The only inputs to the gate are delivered camera frames. A visible opposing tank must have a nearby radius-14 projectile and pairs of radius-10 projectiles with at least two different angular separations in the past 60 ticks. A same-frame pair is assigned to its nearest Spread Shot launch angle. After 24 ticks the first positive observation locks the decision for the duel. Any skipped frame up to that point assigns the gap policy, otherwise the regular policy. The decision cannot detect future gaps or distinguish constant latency from clean input. A switched specialist warms its state on at most 64 previous camera frames. It cannot observe the opponent identity or server state. Its reconstructed earlier commands can differ from those executed by Orrery.

## Search

The exploratory screen compared Orrery and six alternatives on the same 16 starts, both seats, against Sextant GRU, Equinox, Polar and Orrery. Orbitals was the only alternative ahead of Orrery. The next search added ten seeded alternatives that retain Orrery aim but estimate short-term collision costs in nine movement directions from visible projectile tracks. The search ranked agents by mean win minus loss, plus 0.12 times normalized remaining health difference. In each delivery group, three challengers continued from 24 games each to 96 new games each against a matched Orrery baseline. A challenger needed a raw point gain above two percentage points on that second set. Draws earn half a point.

With intermittent frames, Orrery scored 60.42% and the best challenger scored 51.56%. With full-rate frames, gated Orbitals scored 64.06% versus 59.90% for Orrery. The frozen local.json applies the existing Orbitals model to detected full-rate mirrors and keeps Orrery for the other cases. The learned element is the policy selection, with no neural weight updates. The movement search produced no replacement.

## Reproduction

From rikhil/, use a clean copy to preserve frozen files. All games run sequentially in the Node process.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node --test --test-concurrency=1 test/prismarc.test.js
node season7/prismarc/train.js
node season7/prismarc/learn.js
node season7/prismarc/verify.js 6
```

To run the wrapper, import createPrismArc from index.js. Supply the object from local.json, arena side, an already constructed Orrery controller and the createAgent factory in that order. The specialist is constructed only after a positive gate. No shared dispatch changes are needed for verification.

The verification schedule uses both seats on fresh starts against the four training policies and four held policies (Facets, Squall, Beacon and Intercept). Arena, jitter and sampled modes were not used in the selection tournament. It also runs each non-Spread opponent from the Equinox recipe in center, short, half and burst modes. These controls measure false activation only. The bootstrap draws 4,000 paired samples within delivery modes, retaining both seats for a start. Subgroups are exploratory and reflect these specific policies.

## Independent comparison

| Group | Orrery W/L/D | PrismArc W/L/D | Orrery points | PrismArc points | Gain in pp [95%] |
|---|---:|---:|---:|---:|---:|
| All | 397/264/107 | 419/228/121 | 58.66% | 62.43% | +3.78 [1.76, 5.79] |
| Training policies, fresh starts | 200/135/49 | 194/124/66 | 58.46% | 59.11% | +0.65 [−1.95, 3.26] |
| Held policies | 197/129/58 | 225/104/55 | 58.85% | 65.76% | +6.90 [4.04, 9.77] |
| Uninterrupted | 175/119/90 | 197/83/104 | 57.29% | 64.84% | +7.55 [3.65, 11.46] |
| Delivery stress | 222/145/17 | 222/145/17 | 60.03% | 60.03% | 0 [0, 0] |

The gate recognized 767 of 768 mirror duels and switched in all 384 uninterrupted duels. No delivery-stress game switched. All 344 off-target controls (43 other classes) stayed on Orrery. The gain came chiefly against held opponents. Direct performance against Orrery itself was 48.44% over 96 games, so these measurements do not establish a head-to-head advantage or general dominance.

| Stage | Games | Ticks |
|---|---:|---:|
| Screen | 224 | 220,416 |
| Search and selection | 1,344 | 965,517 |
| Verification and controls | 1,880 | 1,320,373 |
| Total | 3,448 | 2,506,306 |

All results are local simulator outcomes. Totals exclude unit tests.
