# Testing a successor to Haven 2

## Speed and the opponent mix

Across [28 variants of seven classes](http://127.0.0.1:8765/studies.html?study=sunpowered), Rapid 5 and Rapid 7 both scored **95.33%**. Rapid 5 won 5,212 games, lost 237 and drew 39. Rapid 7 traded 26 of those draws for 13 more wins and 13 more losses in aggregate. Haven 2 scored 94.43%. With the same stat change and no Trim response, Five scored just 90.82%. These 27,440 games used fourteen settings and seven fresh starts per pairing in both seats. Reproduce with `S4_MAX_WORKERS=1 node season7/sundial/speed.js run powered`.


At the original speed, Sundial and Haven 2 scored 94.32% and 94.26% on [one 48-class roster](http://127.0.0.1:8765/studies.html?study=sunclassic), a change of +0.06 points [−0.11, 0.22]. On [another roster](http://127.0.0.1:8765/studies.html?study=sunother), scores were 92.43% and 92.36%, a gain of +0.07 [−0.10, 0.24]. Both panels include 10,752 duels per player in fourteen settings.

The [six-class comparison](http://127.0.0.1:8765/studies.html?study=sunfragile) included four variants each of Annihilator, Hybrid, Rocketeer, Predator, Hunter and Sprayer. Stout scored **94.57%**, with 3,784 wins, 190 losses and 58 draws. Haven 2 scored **91.75%**, with 3,676 wins, 309 losses and 47 draws. The gain was 2.81 points [1.93, 3.66]. At speed six the same pilot scored 93.08%, and at speed seven it scored 91.88%. The paired intervals keep both seats of a layout together. This subset does not establish an overall ranking.

Reproduce with `S4_MAX_WORKERS=1 node season7/sundial/recipe.js run classic other` and `S4_MAX_WORKERS=1 node season7/sundial/speed.js run fragile` from a clean results directory.

## Training league after epoch two

Seven players each faced the [14 Spread Shot pilots](http://127.0.0.1:8765/studies.html?study=sunpeers) and [34 other opponents](http://127.0.0.1:8765/studies.html?study=sunlines) from the evolving training league. Each played 6,720 games, five new starts in both seats under fourteen settings. Haven 2 scored 88.94% by opponent and 90.23% by class. Sundial scored 89.06% and 90.28%, respectively. Rapid 5 scored 88.73% and 90.07%. All six alternatives had paired 95% intervals that included zero change against Haven 2. There are nine classes and 48 pilots in this development pool.

The separate [six-opponent mirror study](http://127.0.0.1:8765/studies.html?study=sunmirror) found Sundial 0.74 points behind Haven 2 [−1.69, 0.17]. This trial had 2,688 games per arm. Reproduce from a clean results directory with one worker per command.

```sh
export S4_MAX_WORKERS=1
node season7/sundial/pressure.js run lines peers
node season7/sundial/pressure.js report
node season7/sundial/recipe.js run mirror
```

## Rapid 5 against all 48 classes

**Rapid 5 scored 95.00% against Haven 2's 94.24%.** The [paired comparison](http://127.0.0.1:8765/studies.html?study=rapidfield) used one fixed opponent per class, eight new layouts per setting, both seats, a 1,500-tick limit and all 14 delivery and arena settings. Each bot played 10,752 games. The full run covered 32,256 duels and 10,523,354 ticks. The measured advantage describes this simulator roster.

| Bot | Wins | Losses | Draws | Score | Change from Haven 2 in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Haven 2 | 10,050 | 536 | 166 | 94.24% | Reference |
| Rapid 5 | 10,107 | 431 | 214 | 95.00% | +0.75 [+0.33, +1.19] |
| Rapid 7 | 10,102 | 568 | 82 | 94.34% | +0.09 [−0.10, +0.28] |

Rapid 5 converted 323 of Haven 2's losses to wins and 246 wins to losses. It scored higher against 22 opponents, lower against 16 and tied against 10. The largest gain was against Factory, +9.38 points. Auto Gunner cost 4.02 points and Penta Shot cost 3.57 points. The most difficult opponent remained Spread Shot. Rapid 5 won 63, lost 60 and drew 101. These individual matchups are exploratory.

| Camera settings | Games per bot | Rapid 5 | Haven 2 | Paired change in points |
| --- | ---: | ---: | ---: | ---: |
| Five regular | 3,840 | 94.80% | 94.18% | +0.63 [−0.05, +1.33] |
| Five irregular | 3,840 | 94.31% | 93.54% | +0.77 [−0.03, +1.55] |
| Four two-tick | 3,072 | 96.09% | 95.20% | +0.90 [+0.21, +1.58] |

The full comparison weights each setting equally. Intervals use 4,000 paired bootstrap samples within each opponent and setting. A separate sensitivity check resampled 48 whole opponents with replacement 10,000 times, yielding a central 95% range of +0.07 to +1.49 points. Omitting any single opponent left a gain between 0.57 and 0.85 points. Neither analysis establishes performance against a different pilot for every class. The independent sibling-engine replication below remains inconclusive.

From `rikhil/` the first command reads the saved records. The last command replays the experiment in a clean results directory.

```sh
node season7/sundial/field.js full
node --test --test-concurrency=1 test/field.test.js test/rapid.test.js
S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/sundial/rapid.js run regular uneven two
```

The priority is a better fixed controller on varied opponents. Score gives a win one point, a draw half and a loss zero. All candidates can see their own equipped stats and the same delivered camera frames. The evaluator keeps opponent identity, connection settings, layout seeds and game outcomes out of policy inputs.

## Six Factory opponents

[This development panel](http://127.0.0.1:8765/studies.html?study=rapidfactories) uses the five Factory lines available after the second epoch of league training and School. Each of the five controllers played 16 layouts in both seats for all six opponents and 14 settings. The 13,440 games took 3,236,193 ticks. Each opponent and setting counts equally.

| Controllers with identical terminal records | Wins | Losses | Draws | Score |
| --- | ---: | ---: | ---: | ---: |
| Haven 2 and Rapid 7 | 2,221 | 466 | 1 | 82.65% |
| Five, Rapid 5 and Stout | 2,313 | 372 | 3 | 86.10% |

Five changes only the stat allocation on Haven 2. This accounts for the entire **+3.46 points [+2.18, +4.76]** on this panel. The slower build gained against each of the six opponents. School accounted for 47 of the 93 extra points, scoring 172 of 448 possible points against Rapid 5. Even a precise estimate on these related pilots can change with a different roster.

Reproduce from a clean results directory with `S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/sundial/pressure.js run factories` and check the equalities with `node --test test/sundial.test.js`.

## Keep the build fixed

On the original speed-seven build, Variable adds the timing gate for Rocketeer. Volley adds the two-volley Hunter and Predator response. Gyre instead replaces Variable's full-rate Spread Shot response with the winner of the earlier qualification. Sundial uses both. The first mixed check has only three starts per condition and opponent, and 288 games per controller.

| Controller | W / L / D | Score | Difference from Haven 2, points |
| --- | ---: | ---: | ---: |
| Haven 2 | 192 / 59 / 37 | 73.09% | Reference |
| Variable | 195 / 56 / 37 | 74.13% | +1.04 |
| Volley | 194 / 57 / 37 | 73.78% | +0.69 |
| Gyre | 189 / 55 / 44 | 73.26% | +0.17 |
| Sundial | 188 / 56 / 44 | 72.92% | −0.17 |

The paired 95% interval for Sundial was [−2.60, +2.26]. It took two extra wins against Hunter and three against Rocketeer while giving up three wins against Predator. It also lost ground to a more mobile Spread Shot. This is insufficient for promotion.

## Change the build before the match

A separate panel used 12 pilots, six settings, four starts and both seats. Five is the same controller as Seven with two of its speed points transferred into durability. Rapid5 and Rapid7 add the same [Trim](../trim/README.md) network gated by visible activity. Each changes the equipped build only at the start of a game.

| Controller | W / L / D | Score | Paired change from Haven 2 in points |
| --- | ---: | ---: | ---: |
| Haven 2 | 481 / 61 / 34 | 86.46% | Reference |
| Seven | 483 / 59 / 34 | 86.81% | +0.35 [−0.35, +1.04] |
| Five | 455 / 49 / 72 | 85.24% | −1.22 [−3.39, +1.04] |
| Rapid5 | 498 / 57 / 21 | 88.28% | +1.82 [−0.26, +3.99] |
| Rapid7 | 495 / 63 / 18 | 87.50% | +1.04 [−0.09, +2.17] |

Rapid5 converted 27 Haven 2 losses and 17 draws into wins. It turned 23 wins into losses. The top result came from a comparison of several candidates and the interval includes a tie. Treat this as a decision about which builds to investigate.

## Reproduce

Use a disposable checkout with the [project setup](../../README.md#setup) and run from `rikhil/`. The first two commands show the complete schedules. The last three replay the initial experiments and check the published observations.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/sundial/recipe.js show
node season7/sundial/speed.js show
node season7/sundial/recipe.js run short
node season7/sundial/speed.js run speed
node --test --test-concurrency=1 test/sundial.test.js
```

The [league schedule](pressure.js) uses only 48 actors restored after the second training epoch. The 34 non-mirrors and 14 Spread Shot pilots have the same number of starts per setting. Read both outcomes with equal weight per pilot and equal weight per class. The Factory comparison and the two-class choice of School or Haven 2 are separate. This is a training challenge. It does not use the external benchmark or a sealed evaluation.

```sh
node season7/sundial/pressure.js show
node season7/sundial/pressure.js run lines peers factories raiders
node season7/sundial/pressure.js report
```

The [local transfer check](away.js) runs a sibling simulator when installed at the sibling checkout path. The native two-tick feed is primary. A settled-camera variant is a diagnostic on identical starts. Run the baseline first and keep each arm's output file. Independent simulator results cannot establish a win rate in public games.

```sh
node season7/sundial/away.js run demo Haven2 Rapid5 Rapid7
node season7/sundial/away.js run sibling Haven2 Rapid5 Rapid7
```

## Rapid 5 playable challenger

Select **Rapid 5** in the [local arena](http://127.0.0.1:8090/) or load [the exported weights](../../models/rapid5.json) in the normal registry. Its equipped level-45 stats in server order are `0/7/7/7/5/4/3/0`. Its two recurrent networks choose from 11 tactical actions. The stream filter and fallback margin restrict when they can change the Variable pilot's command. Haven 2 remains the default.

```sh
node season7/sundial/challenger.js verify
npm run duel -- 2003999701 Haven2 standard 0 60 Rapid5
node season7/sundial/transport.js sibling
node --test --test-concurrency=1 test/rapid.test.js test/arena-rapid.test.js
```

The sibling-engine panel used 14 pilots, each in a distinct class. Each played eight starts in both seats with a 2,250-tick cap. The camera variants share starts and are reported separately. These 1,344 games include 224 per pilot per variant. A further 36 short interface checks are excluded from the estimates.

| Camera | Controller | Wins | Losses | Draws | Score | Paired difference in points |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Native | Haven 2 | 177 | 47 | 0 | 79.02% | Reference |
| Native | Rapid 5 | 188 | 32 | 4 | 84.82% | +5.80 [+1.56, +10.27] |
| Native | Rapid 7 | 179 | 45 | 0 | 79.91% | +0.89 [−0.89, +3.13] |
| Settled | Haven 2 | 180 | 44 | 0 | 80.36% | Reference |
| Settled | Rapid 5 | 183 | 37 | 4 | 82.59% | +2.23 [−2.01, +6.47] |
| Settled | Rapid 7 | 182 | 42 | 0 | 81.25% | +0.89 [−0.89, +3.13] |

On the native feed Rapid 5 converted 21 losses into wins and nine wins into losses. The intervals resample starts within each opponent and keep the two seats together. They measure uncertainty conditional on these particular opponents. The diagnostic variant has a smaller point estimate and wider uncertainty around zero.

On 24 matched streams with 6,040 delivered frames, the median CPU time per frame over five passes was 87.50 microseconds for Haven 2, 98.64 for Rapid 5 and 95.49 for Rapid 7. Rapid 5's 95th percentile wall time was 277 microseconds. Training, physics, startup and transmission are excluded.

The separate [isolation check](isolation.json) compared Sundial and Haven 2 against 44 classes outside the four intended interventions. All 3,696 paired outcomes matched. Two wins finished earlier, against Triplet and Sprayer. This result applies only to Sundial's changes.

## Replication on fresh layouts and opponents

The first sibling result overestimated the size of the advantage on a larger set. The second comparison used 18 new starts with both seats per opponent, two new pilots for each of the 12 mutated classes, plus the existing School and Haven 2 references. Each camera check has 936 games per controller. The primary comparison gives each of the 14 classes equal weight. The [dashboard](http://127.0.0.1:8765/studies.html?study=crossednative) instead weights the 26 opponents equally, so each of the twelve classes with two pilots contributes twice the weight of each remaining class.

| Feed | Bot | Wins / losses / draws | By class | Paired difference by class in points | By opponent |
| --- | --- | ---: | ---: | ---: | ---: |
| Native | Haven 2 | 798 / 138 / 0 | 82.84% | Reference | 85.26% |
| Native | Rapid 5 | 804 / 124 / 8 | 83.53% | +0.69 [−1.59, +3.08] | 86.32% |
| Native | Rapid 7 | 795 / 141 / 0 | 82.64% | −0.20 [−1.29, +0.89] | 84.94% |
| Settled | Haven 2 | 798 / 138 / 0 | 82.84% | Reference | 85.26% |
| Settled | Rapid 5 | 801 / 127 / 8 | 82.94% | +0.10 [−2.43, +2.68] | 86.00% |
| Settled | Rapid 7 | 795 / 141 / 0 | 82.64% | −0.20 [−1.29, +0.89] | 84.94% |

Rapid 5 gained six wins against one Penta Shot and lost ten against the other on the native feed. Rapid 7 lost ten games against the same opponent. Across all rivals the opponent-weighted gain for Rapid 5 was 1.07 points [−1.01, +3.15]. The interval and variation across opponents favor keeping Haven 2 as the default while testing which tactical decisions account for those reversals.

In the separate [primary-simulator mirror rematch](http://127.0.0.1:8765/studies.html?study=sunrematch), Sundial scored 50.76% (891/857/492) against Haven 2's 49.58% (854/873/513). The gain was 1.18 points [+0.31, +2.03] over 2,240 games each. This panel has only five closely related Spread Shot opponents and includes self-play. Each represents a different combination of the same mechanisms.

```sh
node season7/sundial/away.js run crossed Haven2 Rapid5 Rapid7
node season7/sundial/transport.js crossed
node season7/sundial/recipe.js run rematch
node --test --test-concurrency=1 test/rapid.test.js test/studies.test.js
```

## Alternate roster

The [alternate roster](http://127.0.0.1:8765/studies.html?study=rapidchanged) played 28,224 games across all 48 classes. It uses the second stock opening in 46 classes, Haven 2 for Spread Shot and School for Factory. These are familiar development policies with fresh seeds. Each class played seven new starts under each of 14 settings, with both seats per start. Intervals resample paired starts within the fixed class and setting.

| Player | Wins / losses / draws | Score | Change from Haven 2 in points with 95% interval |
| --- | ---: | ---: | ---: |
| Haven 2 | 8,815 / 389 / 204 | 94.78% | Reference |
| Rapid 5 | 8,976 / 303 / 129 | 96.09% | +1.31 [0.95, 1.69] |
| Rapid 7 | 8,948 / 402 / 58 | 95.42% | +0.64 [0.46, 0.82] |

Rapid 5 converted 205 losses to wins but also reversed 131 Haven 2 wins. Rapid 7 lost 13 more games than Haven 2 despite the score increase. Run `S4_MAX_WORKERS=2 node season7/sundial/rapid.js run changed` from a clean results directory and verify with `node --test test/build-transfer.test.js`.

## Mutations of sixteen classes

The [steering trial](http://127.0.0.1:8765/studies.html?study=rapidintense) used three mutations per class, five new layouts per setting and both seats. All four players faced all 6,720 games including every delivery profile. Intervals resample paired starts within each opponent and setting.

| Build | Reference W / L / D | With Rapid W / L / D | Reference score | Rapid score | Change in points with 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Five | 6,210 / 276 / 234 | 6,322 / 300 / 98 | 94.15% | 94.81% | +0.65 [0.39, 0.95] |
| Seven | 6,256 / 379 / 85 | 6,284 / 402 / 34 | 93.73% | 93.76% | +0.04 [−0.19, 0.27] |

Both corrections traded draws for more wins and more losses. At speed five, 121 draws turned into wins and 18 turned into losses. The extra wins outweighed the losses when a draw is worth half a win. Reproduce with `S4_MAX_WORKERS=2 node season7/sundial/rapid.js run intense` in a clean results directory.

## Separating Penta Shot builds and steering

The [primary simulator follow-up](http://127.0.0.1:8765/studies.html?study=rapidexchange) crossed two Penta Shot builds with the two policies from the sibling replication. Each of the four pairings faced five players on 10 fresh starts in both seats under four camera settings. These are targeted diagnostics after observing a reversal. The effects are conditional on these two opponents.

| Bot | Wins / losses / draws | Score | Difference from the same build without Rapid, in points |
| --- | ---: | ---: | ---: |
| Haven 2 and Variable, each | 281 / 7 / 32 | 92.81% | Reference at 7 |
| Rapid 7 | 274 / 46 / 0 | 85.63% | −7.19 [−10.31, −4.06] |
| Five | 254 / 7 / 59 | 88.59% | Reference at 5 |
| Rapid 5 | 275 / 42 / 3 | 86.41% | −2.19 [−5.63, +1.25] |

The largest loss came on the full-rate large arena with shapes. In that setting both speed-seven pilots won 46 of 80, but Rapid 7 lost 34 while Variable lost two and drew 32. Over all four modes, Rapid 7 converted only three Variable losses to wins and reversed 26 wins. This motivates learning when to keep the existing pilot in control. Test with `node season7/sundial/fan.js run exchange` and `node --test test/steering.test.js` from the project directory.
