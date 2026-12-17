# Gannet · combining the learned pilots

Every arm keeps Rapid 5's build. Pair combines [Arc's Rocketeer response](../spindle/rock/README.md) with the full-rate [Gyre](../gyre/README.md) specialist. Gannet adds the conservative forest from [Luff](../luff/README.md). Neural adds the raw neural model trained on Luff's 93,588 simulated games. Its late movement decision comes from visible camera history. A detector watches from the beginning of each duel and permanently suppresses this correction after recognizing a Spread Shot fan. Free tests the forest without that protection.

## Play Vortex

Choose Vortex in the [arena](http://127.0.0.1:8090/) or run `npm run duel -- 2140500036 Haven2 sampled 0 60 Vortex`. The [exported player](../../models/vortex.json) adds [Dual 5's two-tick mirror response](../gyre/README.md) to Neural. All choices depend on the observed camera stream. Core disables the learned late decision while keeping both mirror responses.

In the [combined trial](http://127.0.0.1:8765/studies.html?study=vortex), Vortex won 136 games, lost 11 and drew 13. Rapid 5 went 123 / 18 / 19 on the same starts. The scores were **89.06% and 82.81%**, a difference of 6.25 percentage points [3.44, 9.06]. The 160 games per player cover ten opponents and four settings, with just two layouts in each cell. This small panel gives two of the four settings to two-tick vision.

The [second simulator](http://127.0.0.1:8765/studies.html?study=gannetsiblingnative) used the same development layouts as the earlier Gannet comparison. Vortex gained **3.17 points [1.88, 4.45]** against Rapid 5 by opponent. Results vary with the opponent pool. In a [separate test of the two-tick component](http://127.0.0.1:8765/studies.html?study=gannetevolvednative) against fourteen evolved Spread Shots, Dual 5 and Rapid 5 tied at 88.06% over 448 games each. Dual 5 had six more wins and six more losses. The faster build also failed to improve in the small [eight-opponent pilot](http://127.0.0.1:8765/studies.html?study=gannetscoutnative).

## Four strong opponents on fourteen settings

In the [first simulator](http://127.0.0.1:8765/studies.html?study=vortexdirect), Vortex went 231 / 166 / 275 and Rapid 5 went 184 / 177 / 311 across 672 games each. The corresponding scores were **54.84% and 50.52%**, a gain of 4.32 points [2.60, 6.03]. Half credit for a draw matters in these matchups. Vortex scored 58.04% in its direct games with Rapid 5, 54.46% against Haven 2, 51.49% against Armor and 55.36% against School.

The four two-tick conditions accounted for all of the overall gain. At full rate the difference ranged from −4.17 points on the center and physics settings to +2.08 on arena. The five irregular conditions gave the same scores. Each slice uses only six layouts per opponent in each condition. We are keeping the default unchanged while testing the full-rate response on more opponents.

## Choosing a full-rate response

The [full-rate comparison](http://127.0.0.1:8765/studies.html?study=vortexregular) tests five variants with the same legal build, late neural decision and specialist for two-tick mirrors. The existing [Foil models](../foil/README.md) choose between the Gyre response and the original Orbit using the camera history at first detection. Rival keeps Gyre but calibrates the forecast of incoming objects.

| Response | Wins / losses / draws | Score | Change in points with paired 95% interval |
| --- | ---: | ---: | ---: |
| Vortex | 21 / 22 / 77 | 49.58% | Reference |
| Orbit | 23 / 25 / 72 | 49.17% | −0.42 [−3.75, 2.92] |
| Linear | 21 / 20 / 79 | 50.42% | +0.83 [0.00, 1.67] |
| Forest | 22 / 17 / 81 | 52.08% | +2.50 [0.83, 4.17] |
| Rival | 19 / 20 / 81 | 49.58% | 0.00 [−2.92, 2.92] |

Forest converted five losses into draws and one draw into a win. There are only three layouts per opponent and setting here. The intervals hold the four opponents fixed, keep the two seats together and omit any adjustment for comparing multiple variants. A [separate control](http://127.0.0.1:8765/studies.html?study=vortexprotected) found identical outcomes, final health and game lengths on all 144 two-tick or irregular games per player. Reproduce in a clean results directory with `S4_MAX_WORKERS=1 node season7/gannet/fullrate.js run regular protected` and `node season7/gannet/fullrate.js report regular protected`.

## Fifty-opponent replication

[This larger replication](http://127.0.0.1:8765/studies.html?study=gannetexpandednative) uses 48 new variants of sixteen classes plus School and Haven 2, with twelve fresh layouts per opponent in both seats. The two singletons have three times the weight of a variant in the class average. The earlier 26-opponent study and this one both use the second simulator.

| Player | Wins / losses / draws | Score by opponent | Score by class |
| --- | ---: | ---: | ---: |
| Haven 2 | 1,057 / 142 / 1 | 88.13% | 85.30% |
| Rapid 5 | 1,068 / 115 / 17 | 89.71% | 86.61% |
| Vortex | 1,089 / 103 / 8 | 91.08% | 88.89% |

Vortex gained **1.38 points [0.42, 2.29]** over Rapid 5 and **2.96 [1.17, 4.75]** over Haven 2 by opponent. By class these gains were 2.28 [0.50, 3.86] and 3.59 [0.93, 6.13]. Vortex turned twenty Rapid 5 losses into wins and nine wins into losses. A further ten draws became wins and one loss became a draw. The [settled camera](http://127.0.0.1:8765/studies.html?study=gannetexpandedsettled) diagnostics used the same starts. They are excluded from these estimates.

## Initial results

The [initial primary trial](http://127.0.0.1:8765/studies.html?study=gannetfirst) used twelve altered rivals in four settings, 192 games per policy. Rapid 5 scored 85.42%, Pair 86.46%, Gannet 85.16% and Neural 86.98%. Neural's gain over Rapid 5 was +1.56 percentage points with an interval of [−1.04, 4.17]. A [separate mirror check](http://127.0.0.1:8765/studies.html?study=gannetpeer) gave every arm six wins, six losses and 60 draws. Pair and Gannet matched in all terminal values.

In the second simulator, an [initial check](http://127.0.0.1:8765/studies.html?study=gannetflightnative) against 14 rivals gave Neural 83.93% against Rapid 5's 82.14%. The [larger study](http://127.0.0.1:8765/studies.html?study=gannetsiblingnative) used two fresh variants of each of twelve classes plus School and Haven 2. Every actor played both seats on 24 layouts per opponent. Screens in this simulator deliver a camera frame every two ticks. Gyre's full-rate response does not activate here.

| Player | Native wins / losses / draws | By opponent | By class | Change from Rapid 5 by class in points with 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Rapid 5 | 1,090 / 143 / 15 | 87.94% | 85.45% | Reference |
| Pair | 1,103 / 131 / 14 | 88.94% | 86.38% | +0.93 [0.45, 1.45] |
| Gannet | 1,109 / 125 / 14 | 89.42% | 86.83% | +1.38 [0.71, 2.08] |
| Neural | 1,123 / 112 / 13 | 90.50% | 87.83% | +2.38 [1.41, 3.39] |
| Vortex | 1,136 / 110 / 2 | 91.11% | 88.95% | +3.50 [1.86, 5.17] |

The dashboard weights all opponents equally. Class weighting instead gives each of 14 tank classes equal mass, so School and Haven 2 each get twice the weight of a variant. Neural gained **1.45 points by class [0.67, 2.27] over Pair**. That comparison isolates Luff, as both arms have the same Arc and Gyre. The main and settled cameras reuse the same layouts. They are separate diagnostics. Bootstrap intervals resample layouts within each opponent with both seats together.

## Runtime

[Timing](cost.json) replays 8,012 camera frames from 25 Rapid 5 streams, with a warm-up and seven passes in rotating order. Median CPU time per delivered frame was 127 µs for Rapid 5, 130 for Pair, 135 for Gannet and 134 for Neural. The same test measured 117 µs for Dual 5 and 124 µs for Vortex, which adds the two-tick Gyre response to Neural. Timing depends on the host, frame mix and concurrent work. These measurements cover inference only.

## Reproduction

Run the following from `rikhil/` in a clean results directory. The second simulator requires the sibling checkout under `danny/booster/sim/`. Each run checks that the starting positions agree before comparing the outcomes.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/gannet/recipe.js run first peer
node season7/gannet/recipe.js report first peer
node season7/gannet/away.js run flight Rapid5 Pair Gannet Neural Wait Haven2
node season7/gannet/fusion.js run combined direct
node season7/gannet/fusion.js report combined direct
node season7/gannet/away.js run sibling Rapid5 Pair Gannet Neural Vortex
node season7/gannet/away.js report sibling Rapid5 Pair Gannet Neural Vortex
node season7/gannet/away.js report sibling Pair Neural
node season7/gannet/away.js run scout Rapid5 Dual5 Rapid7 Dual7
node season7/gannet/away.js run evolved Rapid5 Dual5
node season7/gannet/away.js run mirrors Rapid5 Dual5 Rapid7 Dual7
node season7/gannet/away.js run expanded Rapid5 Haven2 Vortex
node season7/gannet/away.js report expanded Rapid5 Vortex
node season7/gannet/away.js report expanded Haven2 Vortex
node season7/gannet/release.js verify
node season7/gannet/cost.js
node --test --test-concurrency=1 test/gannet.test.js test/dual.test.js test/vortex.test.js
```

## Two-tick mirrors in the first simulator

On [eight related Spread Shot pilots](http://127.0.0.1:8765/studies.html?study=vortexshowdown), Vortex went 287 / 38 / 187 (wins / losses / draws), up from 98 / 108 / 306 for Rapid 5. The gain was 25.29 percentage points [22.17, 28.22]. The same comparison on [fourteen evolved Spread Shot pilots](http://127.0.0.1:8765/studies.html?study=vortexchallenge) gave 494 / 31 / 35 versus 479 / 38 / 43, a much smaller +1.96 points [−0.45, 4.38]. These are different development opponents. The paired 95% intervals resample starts within each opponent and setting, keeping both seats together.

Across the two trials, Rapid 5, Pair and Neural produced identical terminal records. Core and Vortex also agreed exactly. The two-tick specialist explains the gain in these trials. [Outrigger](../outrigger/README.md) instead changed how the full-rate specialist values projected interceptions. Its gain of 0.83 points was uncertain [−3.33, 5.00].

```sh
S4_MAX_WORKERS=1 node season7/gannet/fusion.js run showdown challenge
node season7/gannet/fusion.js report showdown challenge
```

## Full-rate and irregular delivery

These panels use the same roster of 48 classes, with School as Factory and Haven 2 as Spread Shot. Every cell has five new layouts played in both seats. There are 2,400 games per pilot in each panel. The interval estimates hold opponents fixed and resample paired starts within setting and opponent.

| Delivery | Haven 2 | Rapid 5 | Arc | Vortex | Vortex against Haven 2 in points [95% interval] |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Full-rate](http://127.0.0.1:8765/studies.html?study=vortexfixedfive) | 93.48% | 93.17% | 93.50% | 94.25% | +0.77 [0.00, 1.56] |
| [Irregular](http://127.0.0.1:8765/studies.html?study=vortexlatefive) | 92.83% | 94.19% | 94.27% | 94.13% | +1.29 [0.31, 2.27] |

Vortex recorded 2,226 wins, 102 losses and 72 draws on full-rate feeds. Against School, Vortex earned just 22 points in 50 games. The margin against Haven 2 over the whole panel reaches zero at the lower bound. Irregular delivery produced 2,249 wins, 131 losses and 20 draws. Arc scored slightly higher there. These comparisons do not establish superiority over every pilot or every setting.

```sh
S4_MAX_WORKERS=1 node season7/gannet/fusion.js run fixedfive latefive
node season7/gannet/fusion.js report fixedfive latefive
```

## Full-rate ablation

The [fixed field](http://127.0.0.1:8765/studies.html?study=gannetfixed&reference=Pair) includes School and Haven 2. All six policies faced 48 opponents across five full-rate conditions with eight starts and both seats in each cell. Of 3,840 games, Neural won 3,562, drew 121 and lost 157. At half credit per draw it scored **94.34%**. Pair scored 93.66% and Rapid 5 scored 93.15%. Neural gained 0.68 points [0.30, 1.05] against Pair with the same build and the same mirror and Rocketeer responses. Its gain over Rapid 5 was 1.18 points [0.76, 1.60]. The intervals use matched starts within each opponent and condition.

```sh
node season7/gannet/recipe.js report fixed
S4_WORKERS=1 S4_MAX_WORKERS=1 node season7/gannet/recipe.js run fixed
```

## Fixed two-tick field

Vortex scored **96.25%** in the [48-class two-tick panel](http://127.0.0.1:8765/studies.html?study=vortexhalffive), winning 1,843 games, losing 67 and drawing ten. Each of the four players had five layouts per opponent and setting in both seats. The roster includes School and Haven 2. Vortex improved by 1.35 points [0.44, 2.29] against Haven 2 and by 0.44 points [−0.05, 0.96] against Rapid 5. Use `node season7/gannet/fusion.js report halffive` for the comparison with Rapid 5.

## Changing opponents and delivery

On [48 new variants](http://127.0.0.1:8765/studies.html?study=vortexgeneralize), Vortex scored **95.62% versus Rapid 5's 95.27%** in 5,376 games per player. The matched change was +0.35 percentage points [0.03, 0.69]. Each of 16 classes contributed three variants. Every variant faced every player in both seats of four layouts per setting across all 14 settings. There were no opposing Spread Shots. Neural and Vortex agreed on every terminal record.

Two further tests isolate the learned late adjustment while holding the pilot and build fixed. Each fixed opponent and setting uses eight new layouts played in both seats. The [irregular feed](http://127.0.0.1:8765/studies.html?study=gannetdelayed) comparison gave Neural 94.58% versus 94.23% for Pair in 3,840 games per player, a difference of +0.35 points [−0.07, +0.74]. The [two-tick feed](http://127.0.0.1:8765/studies.html?study=gannetsampled) gave 96.13% versus 95.77% in 3,072 games each, a difference of +0.36 points [+0.07, +0.65]. Intervals resample the paired layouts within each opponent and setting.

```sh
node season7/gannet/fusion.js report generalize
node season7/gannet/recipe.js report delayed sampled
node --test --test-concurrency=1 test/gannet.test.js
```

## Further transfer checks

Against 36 changed pilots across twelve classes, Neural scored 91.72% against 91.41% for Rapid 5. The paired change of +0.32 points [−0.26, +0.90] covered a tie in 3,456 games per option. On the separate panel of 34 evolving non-mirror opponents, the same comparison was −0.03 [−0.21, +0.15] in 5,712 games each. Pair had the same terminal score as Rapid 5 on that panel.

In the four-arm comparison against [34 evolving non-mirror pilots](http://127.0.0.1:8765/studies.html?study=vortexoutsiders), Vortex scored 89.61%, Rapid 5 and Arc each 89.60%, and Haven 2 88.67%. Each arm played 4,760 games. Against [14 evolving mirror opponents](http://127.0.0.1:8765/studies.html?study=vortexinsiders), Vortex scored 88.04%, Rapid 5 and Arc each 86.97%, and Haven 2 88.90% over 3,136 games per option. This gives Vortex +1.07 points [0.30, 1.85] against Rapid 5 in the mirror group. The two panels use different numbers of starts per opponent. Keep them separate when interpreting the overall result.

```sh
node season7/gannet/recipe.js report hard league
node season7/gannet/fusion.js report outsiders insiders
```

## Altered opponents and fixed mirrors

[Against 48 altered pilots](http://127.0.0.1:8765/studies.html?study=gannetchanged), Neural won 7,539, lost 434 and drew 91 across fourteen settings. Rapid 5 went 7,455 / 457 / 152. This corresponds to 94.05% versus 93.39%, a gain of 0.66 points [0.33, 0.99]. This comparison includes the combined controller changes. Four opponents were drawn per class for twelve classes.

On [eight fixed mirror builds](http://127.0.0.1:8765/studies.html?study=gannetmirrors), Pair won 201 games, lost 156 and drew 1,563. Rapid 5 went 200 / 211 / 1,509. Preventing losses drove practically the whole 1.46-point gain [0.16, 2.84]. Each of the three extra late movement variants had the same terminal counts as Pair. On 14 evolving mirrors the score rose from 86.35% to 86.81% [−0.08, 1.04 points]. The latter comparison includes irregular and two-tick feeds.

Run `node season7/gannet/recipe.js report changed leaguepeers mirrors` to reproduce these results.
