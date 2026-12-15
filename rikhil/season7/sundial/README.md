# Testing a successor to Haven 2

The priority is a better fixed controller on varied opponents. Score gives a win one point, a draw half and a loss zero. All candidates can see their own equipped stats and the same delivered camera frames. The evaluator keeps opponent identity, connection settings, layout seeds and game outcomes out of policy inputs.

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
