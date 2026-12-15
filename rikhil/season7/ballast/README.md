# Ballast · changing the build

Moving every speed point into health and body damage looked attractive against recent Spread Shot and Factory policies. The same setup drew too often on a 48-class test. We kept it as a difficult opponent and retained faster builds for general play.

Each build spends exactly 33 legal points on the server. The frozen Windrose controller keeps its original timing constants for the Plain arms. This isolates what happens when a strong controller drives a different build. It also means some control assumptions can be wrong, especially at low speed.

## First comparison

The six opponents were Windrose, Orrery, Triplet, Auto 5, Kitehawk and Factory. Everyone played two new starts per opponent and setting with both seats, six settings and a 1,200-tick horizon. The screen compared 17 players, including the control. Results below weight opponents equally. They are selection evidence.

| Player | Stats in server order | W / L / D | Score | Gain over Windrose in points with 95% interval |
|---|---|---:|---:|---:|
| Windrose | 0/7/7/7/7/3/2/0 | 72 / 42 / 30 | 60.42% | Reference |
| Plain6 | 0/7/7/7/6/4/2/0 | 85 / 26 / 33 | 70.49% | +10.07 [4.51, 15.63] |
| Plain2 | 0/7/7/7/2/6/4/0 | 78 / 14 / 52 | 72.22% | +11.81 [7.29, 15.97] |
| Plain0 | 0/7/7/7/0/7/5/0 | 76 / 9 / 59 | 73.26% | +12.85 [7.64, 17.71] |

A separate arm estimates how far a moving opponent could go during the additional travel time. It changes only aim. At speed zero this scored 67.01%. Adding constant pressure improved the number of wins but raised losses to 57. Against Windrose alone, Plain0 won eight, lost one and drew 15, whereas the pressure arm won five and lost 19. Against Triplet, Plain0 drew 21 out of 24.

## Broader test

Each controller played 1,536 fresh games with 48 opponents, eight settings, both seats and a 1,500-tick horizon. The change in opponents, delivery settings and horizon means differences between the two experiments cannot be attributed to a single cause.

| Player | W / L / D | Score | Gain over Windrose in points with 95% interval |
|---|---:|---:|---:|
| Windrose | 1,379 / 110 / 47 | 91.31% | Reference |
| Plain6 | 1,373 / 86 / 77 | 91.89% | +0.59 [−0.42, 1.60] |
| Plain3 | 1,299 / 54 / 183 | 90.53% | −0.78 [−1.82, 0.33] |
| Plain0 | 1,155 / 59 / 322 | 85.68% | −5.63 [−6.71, −4.56] |

Draws earn half credit. The intervals resample starts inside each fixed opponent and setting, with both seats together. Only two starts per cell means the uncertainty estimates are rough. Plain6 cut the loss count by 24 but its overall gain is uncertain.

## Reproduction

All scripts run from `rikhil/` after [setup](../../README.md#setup).

```sh
node --test test/ballast.test.js
node season7/ballast/recipe.js report screen scout
node season7/ballast/recipe.js show
```

In a clean copy, `S4_MAX_WORKERS=2 node season7/ballast/recipe.js run smoke screen scout` regenerates the three panels. The optional [viewer](http://127.0.0.1:8765/studies.html) lets you inspect individual cells.

At each speed we initialize the remaining durability allocation by maximizing (5 + body damage level) × (138 + 20 × health level) subject to legal stat limits. This approximates a stationary trade. The simulation still determines all damage and results. The travel-time correction inverts an approximate drag curve over four Newton updates and caps the adjustment at 0.36 radians. It uses delivered camera positions only.

## Combining a slower build with trained movement

In [11,520 games against a 48-class roster](http://127.0.0.1:8765/studies.html?study=trimfield), the speed-5 Haven 2 build traded two speed points for one health and one body damage point. The 3,840 games per player used five fresh starts in each of eight settings with both seats. We give each opponent and setting equal weight and a draw earns half credit.

| Controller | W / L / D | Score | Difference from Haven5 in points with paired 95% interval |
|---|---:|---:|---:|
| Haven 2 at speed 7 | 3,557 / 227 / 56 | 93.36% | −0.56 [−1.35, +0.21] |
| Haven5 | 3,539 / 166 / 135 | 93.92% | Reference |
| Hybrid5 with [Trim](../trim/README.md) | 3,547 / 243 / 50 | 93.02% | −0.90 [−1.41, −0.40] |

Trim cut draws by 85 but added 77 losses. The most severe change was against Annihilator. Haven5 took 75 of 80 available points, and Hybrid5 took 38.5.

### A camera filter

The [first gate](fender.json) stopped intervening when it saw a large incoming circle. A disappearing 14-pixel circle passes through radii 16, 17, 19, 21 and 23 while it fades. These sizes incorrectly shut off the new controller. Neither filter changed any result or game duration in 240 games each. Unguarded Trim scored 87.50%, compared with 91.88% for Haven5.

On [new starts](fade.json), the corrected filters treat radii 18, 24 and 33 and noncircular objects as reasons to retire. Rapid also requires four views with at least two 14-pixel circles, spaced at least five ticks apart. The same frozen network runs whenever the gate allows an intervention. Both new variants scored 95.28% (341 / 15 / 4) against 92.22% (317 / 13 / 30) for Haven5. The paired gain over 360 games per arm was +3.06 points [1.11, 5.14]. Rapid turned 24 draws into wins and three into losses. It also lost three games that Haven5 won. These 12 opposing pilots test a specific failure mode and this is an exploratory comparison.

## Ten builds with a stronger controller

[Variable](../sirocco/extension.js) applies an additional correction when facing Rocketeer on irregular frames. We held this pilot fixed and screened ten legal builds on 12 opponents, then repeated four of them against 16 different opponents. The second panel includes School, Haven 2 and three other Spread Shot builds. Scores weight the opponents equally even when several use the same class.

| Build in server order | First 360 games each | Next 768 games each | Change from Variable in the second panel |
|---|---:|---:|---:|
| Variable 0/7/7/7/7/3/2/0 | 70.00% | 78.97% | Reference |
| Speed5 0/7/7/7/5/4/3/0 | 73.47% | 80.14% | +1.17 [−0.72, +3.06] |
| Move1 1/7/7/7/5/4/2/0 | 74.17% | 79.43% | +0.46 [−1.30, +2.21] |
| Heal 0/7/7/7/5/4/2/1 | 73.06% | 79.88% | +0.91 [−0.98, +2.80] |

Move1 led [the first screen](scoutelite.json), but the improvement shrank in the [rematch](rematchelite.json). Speed5 lost 41 fewer games than Variable in the rematch and won 23 fewer. None of these paired intervals excluded a tie. Selection and roster changes limit comparisons between columns.

Reproduce from a clean results directory in a disposable checkout.

```sh
export S4_MAX_WORKERS=2
node season7/ballast/cross.js run transfer
node season7/ballast/fender.js run fender fade
node season7/ballast/elite.js run scoutelite rematchelite
node --test --test-concurrency=1 test/ballast.test.js test/fender.test.js
```

## Larger eight-speed comparison

The same frozen Windrose controls ran 75,264 more games, with 46,134,107 ticks in total. Both panels use all 14 settings and a 1,500-tick horizon. A draw counts for half. The [eight-opponent panel](http://127.0.0.1:8765/studies.html?study=ballastdurable) puts half its weight on Spread Shot and a quarter on Factory. Each arm played 2,688 games. On the [48-class panel](http://127.0.0.1:8765/studies.html?study=ballastoverall) each opponent had equal weight in 6,720 games per arm.

| Speed | Eight opponents | Change in points, 95% interval | 48 classes | Change in points, 95% interval |
|---:|---:|---:|---:|---:|
| 7 | 65.22% | Reference | 93.15% | Reference |
| 6 | 65.87% | [−1.00, +2.23] | 92.71% | [−0.97, +0.10] |
| 5 | 65.89% | [−0.87, +2.14] | 92.65% | [−1.05, +0.04] |
| 4 | 65.66% | [−1.02, +1.95] | 92.28% | [−1.43, −0.31] |
| 3 | 67.58% | [+0.87, +3.89] | 91.80% | [−1.89, −0.83] |
| 2 | 67.80% | [+1.06, +4.15] | 90.79% | [−2.89, −1.85] |
| 1 | 68.92% | [+2.18, +5.23] | 89.86% | [−3.84, −2.75] |
| 0 | 69.70% | [+2.94, +6.05] | 88.24% | [−5.46, −4.34] |

Against eight opponents, the slowest build lost 257 games versus Windrose’s 776. It gained 4.48 points despite winning 278 fewer games. Across 48 classes the slowest build drew 1,276 times and Windrose drew 147 times. The overall score fell by 4.90 points. These estimates use different opponent distributions. A speed choice must happen before the duel. Neither controller receives a rival name.

```sh
node season7/ballast/recipe.js report durable overall
# In a clean results directory
S4_MAX_WORKERS=2 node season7/ballast/recipe.js run durable overall
```

## Repeating the narrow-stream filter on 36 changed opponents

[The larger comparison](http://127.0.0.1:8765/studies.html?study=fendercheck) uses 17,280 games with the same equipped speed-5 Haven 2. Three new pilots from each of 12 classes played six paired starts per setting with both seats, eight settings and a 1,500-tick cap. These opponents include seven classes that caused long draws and five classes that exposed the original intervention’s weaknesses. Scores give an equal weight to every opponent. All intervals compare with Haven5 on the same starts.

| Policy | Wins / losses / draws | Score | Change in points with 95% interval |
|---|---:|---:|---:|
| Haven5 | 3,089 / 110 / 257 | 93.10% | Reference |
| Hybrid5 | 3,171 / 268 / 17 | 92.00% | −1.10 [−1.82, −0.35] |
| Large | 3,302 / 122 / 32 | 96.01% | +2.91 [+2.37, +3.44] |
| Rapid | 3,302 / 122 / 32 | 96.01% | +2.91 [+2.37, +3.44] |
| Wait | 3,297 / 122 / 37 | 95.93% | +2.84 [+2.33, +3.36] |

Rapid converted 215 of the original 257 draws to wins and 14 to losses. It also converted 32 losses to wins, while 30 original wins became losses and four became draws. The largest gains were on Flank Guard (+10.24 points) and Twin (+6.08). The five other classes with an improvement were Twin Flank, Penta Shot, Triple Twin, Machine Gun and Triplet. Differences depend on camera and layout. The gain on open starts was 9.49 points and the gain at half rate was 0.12 points. These controls isolate the stream rule on the slower build. The standard speed-7 bot is outside this comparison.

Run `node --test test/fender.test.js` to audit the archived outcomes. To replay, use `S4_MAX_WORKERS=2 node season7/ballast/fender.js run fendercheck` with a clean results directory.

## Repeating the Trim comparison at three speeds

The [matched build trial](http://127.0.0.1:8765/studies.html?study=gearcross) ran 18,816 games. Twelve pilots, including four Spread Shots, each played eight starts in both seats at each of 14 settings. The comparison weights each pilot equally. At each speed the baseline uses Variable and the treatment adds the original Trim correction. Variable alone at speed seven scored 69.40%.

| Speed | Variable at this speed | With Trim | Change in points with paired 95% interval |
| --- | ---: | ---: | ---: |
| Six | 70.46% | 69.40% | −1.06 [−1.88, −0.30] |
| Five | 70.37% | 70.42% | +0.06 [−0.82, 0.91] |
| Four | 71.67% | 72.60% | +0.93 [0.15, 1.71] |

Trim at speed four lost 419 games versus the control's 371, while draws fell from 781 to 635. Its score advantage comes with a higher chance of losing. The pilot mix favors mirror play. The later Rapid gate is absent. From a clean results directory run `S4_MAX_WORKERS=2 node season7/ballast/elite.js run crossoverelite` and `node --test test/build-transfer.test.js`.

## Delaying the steering change

[Eight policies](http://127.0.0.1:8765/studies.html?study=fenderfield) played the same 5,376 games each across all 48 classes. This panel replaced the usual Spread Shot and Factory opponents with Haven 2 and School. The 14 settings each used four starts per class and both seats. Both speed-five variants traded two points of projectile speed for additional durability. Base5 retained the original Variable controller, Rapid5 could begin adjusting movement after 72 ticks and Wait5 waited until tick 240.

| Player | Wins / losses / draws | Score | Change from Rapid5 in points, paired 95% interval |
| --- | ---: | ---: | ---: |
| Haven 2 | 5,010 / 270 / 96 | 94.08% | −0.49 [−1.05, 0.07] |
| Variable | 5,009 / 271 / 96 | 94.07% | −0.51 [−1.06, 0.05] |
| Base5 | 4,941 / 222 / 213 | 93.89% | −0.69 [−1.00, −0.38] |
| Rapid5 | 5,038 / 245 / 93 | 94.58% | Reference |
| Wait5 | 5,045 / 239 / 92 | 94.70% | +0.12 [−0.14, 0.39] |
| Base6 | 4,980 / 251 / 145 | 93.98% | −0.60 [−1.18, −0.02] |
| Rapid6 | 5,041 / 277 / 58 | 94.31% | −0.27 [−0.85, 0.31] |
| Wait6 | 5,043 / 270 / 63 | 94.39% | −0.19 [−0.78, 0.40] |

Waiting longer at speed five traded six losses and one draw for seven wins in aggregate. This difference remains inconclusive. Run `S4_MAX_WORKERS=2 node season7/ballast/fender.js run fenderfield` to regenerate the 43,008 games in a fresh results directory. Use `node --test test/fender.test.js` to check the published data.
