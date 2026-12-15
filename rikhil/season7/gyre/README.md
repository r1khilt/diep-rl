# Gyre · Spread Shot self-play

## Dual 5 · two-tick mirror response

[Dual 5](../../models/dual5.json) keeps Rapid 5’s legal build and Trim movement. On recognizing a Spread Shot fan, the pilot can select Dynamic2 for full-rate delivery or Fixed0 for regular two-tick delivery. This choice uses only the intervals between delivered camera frames. Irregular delivery keeps the original response. The delayed expert has the same inner controller as during training. The newer aim and movement wrappers run once, outside the switch.

| Comparison | Player | Wins / losses / draws | Score | Difference in points with 95% interval |
| --- | --- | ---: | ---: | ---: |
| [Qualification](http://127.0.0.1:8765/studies.html?study=gyrehalf) | Windrose | 462 / 362 / 136 | 55.21% | Reference |
| Training opponents, five pilots | Fixed0 | 679 / 250 / 31 | 72.34% | +17.14 [14.38, 19.90] |
| [Fresh starts](http://127.0.0.1:8765/studies.html?study=gyrehalves) | Rapid 5 | 34 / 29 / 97 | 51.56% | Reference at five |
| Five other pilots | Dual 5 | 91 / 20 / 49 | 72.19% | +20.63 [15.00, 26.25] |
| Same starts | Rapid 7 | 58 / 44 / 58 | 54.38% | Reference at seven |
| Same five pilots | Dual 7 | 85 / 47 / 28 | 61.88% | +7.50 [0.31, 14.69] |
| [Second simulator](http://127.0.0.1:8765/studies.html?study=gannetscoutnative) | Rapid 5 | 9 / 8 / 31 | 51.04% | Reference |
| Eight mirror pilots, three layouts each | Dual 5 | 25 / 8 / 15 | 67.71% | +16.67 [6.25, 26.04] |
| [Eight pilots, twenty new layouts each](http://127.0.0.1:8765/studies.html?study=gannetmirrorsnative) | Rapid 5 | 75 / 80 / 165 | 49.22% | Reference at five |
| Larger second-simulator trial | Dual 5 | 173 / 64 / 83 | 67.03% | +17.81 [12.34, 23.13] |
| Same layouts, speed seven | Rapid 7 | 124 / 137 / 59 | 47.97% | Reference at seven |
| Larger second-simulator trial | Dual 7 | 151 / 106 / 63 | 57.03% | +9.06 [3.13, 15.31] |
| [Fourteen evolved pilots](http://127.0.0.1:8765/studies.html?study=gannetevolvednative) | Rapid 5 | 384 / 43 / 21 | 88.06% | Reference |
| Same sixteen layouts per pilot | Dual 5 | 390 / 49 / 9 | 88.06% | 0.00 |

The gain against familiar mirror pilots repeated at speed five. At speed seven the small pilot was inconclusive and the larger trial favored Dual 7. The evolved opponents exposed an important limit. Dual 5 traded twelve draws for six wins and six losses, leaving the score unchanged.

Qualification selected the highest conservative rank on the training roster. Fixed0 uses evolved parameters with no neural correction. The first transfer panel covers Haven 2, Rapid 5, Gyre and two other builds under half, sampled, near and far. It uses four layouts per opponent and setting with both seats. All intervals keep both seats of each start together and resample within each pilot and mode. The second simulator replays each layout with a settled camera as a diagnostic. Its 48 native games per arm offer an early check. Each comparison is specific to regular two-tick mirrors.

The Dual 5 room in the [local arena](http://127.0.0.1:8090/) equips both players with Spread Shot. Only the bot samples every other tick. A human's input and display run normally. For the precise offline protocol, play the following pair from `rikhil/`. Both use the same starting conditions. Each policy receives every second frame, and both input queues have two ticks of delay.

```sh
npm run duel -- 1768100022 Haven2 sampled 0 60 Dual5
npm run duel -- 1768100022 Haven2 sampled 0 60 Rapid5
```

After the training step below, reproduce the comparison in a fresh results directory. The last command checks the archived model against the full controller used in the comparisons.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/gyre/selection.js run trainhalf
node season7/gyre/paired.js run halves
node season7/gyre/paired.js report halves
node season7/gannet/away.js run scout Rapid5 Dual5 Rapid7 Dual7
node season7/gannet/away.js run mirrors Rapid5 Dual5 Rapid7 Dual7
node season7/gannet/away.js report mirrors Rapid7 Dual7
node season7/gannet/away.js run evolved Rapid5 Dual5
node season7/gyre/release.js verify
```

## Irregular delivery

The [irregular camera comparison](http://127.0.0.1:8765/studies.html?study=gyregaps) selected Fixed1, which recorded 707 wins, 426 losses and 67 draws against the five training opponents. Windrose went 621 / 524 / 55 on the same 600 starts in both seats. The gain was 7.67 points [4.92, 10.21]. These starts helped choose between nine candidate policies. The interval describes the resampling of paired starts and excludes the effect of choosing the winner. This branch is still experimental. Reproduce with `S4_MAX_WORKERS=1 node season7/gyre/selection.js run traingaps` followed by `node season7/gyre/selection.js report traingaps`.

## Neap · full-rate self-play inside Vortex

The [direct trial](http://127.0.0.1:8765/studies.html?study=vortexdirect) identified weaker full-rate play even though Vortex improved overall. The [new search](neap.js) equips the deployed speed-five build throughout training. It keeps all other Vortex components and substitutes a candidate inside the full-rate mirror branch. With the original parameters the resulting controller has the same hash as the released Vortex.

Each generation screens twenty players on ten starts and retests six on 22 other starts, with both seats for every pairing. The seven opponents include Vortex, Rapid 5, Haven 2, Stout, Armor, Mobile and Windrose. Every fifth slot targets Vortex. Other slots sample uniformly, favor recent losses or use an archived response from a previous generation. Each of the two search families has eight independent restarts. One family tunes only the original parameters. The other also evolves a small network that adjusts movement.

The published two-generation checks verify configuration, model identity, records and counts on both seats. Their 152 short games are excluded from strength comparisons. The full budget is 318,720 games across sixteen restarts. Only completed, verified runs enter the dashboard.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/gyre/neap.js verify neapcheck 0 2
node --test --test-concurrency=1 test/neap.test.js test/gyre.test.js
# Run the longer experiment in a clean results directory.
node season7/gyre/neap.js run neap 0 16
```

## Early pilot

Windrose finished near even against Spread Shot on the [full roster](../windrose/README.md). Gyre trains a separate response for each of three observed frame patterns. This pilot did not establish an upgrade.

| Development comparison | Games each | W / L / D | Score | Change from Windrose in percentage points with 95% interval |
|---|---:|---:|---:|---:|
| Windrose | 420 | 180 / 144 / 96 | 54.29% | Reference |
| Fixed parameters | 420 | 208 / 177 / 35 | 53.69% | −0.60 [−4.52, 3.33] |
| Evolved neural correction | 420 | 185 / 160 / 75 | 52.98% | −1.31 [−4.76, 2.38] |
| Same controller with correction removed | 420 | 181 / 161 / 78 | 52.38% | −1.90 [−5.36, 1.67] |

The fixed response looked promising on irregular frames alone, scoring 61.67% versus 53.33% on that subset. On 400 more paired starts in the same five conditions, it scored **57.06% versus 55.38%**, a difference of +1.69 [−1.13, 4.38]. Only the irregular-frame response changed in this follow-up. Both comparisons use the training opponent roster and fresh starts. Each win earns one point and each draw earns half. The intervals resample starts within each opponent and setting, keeping both seats together.

## Design

[PrismArc](../prismarc/README.md) recognizes a Spread Shot pattern from the visible fan, then chooses a response. If every delivered interval so far spans one tick, the regular response uses Breakwater. A consistent two-tick interval enables a Swell variant. Other intervals use a separate Swell and Drift combination. The selector never receives the transport profile, actual opponent, seed or arena state. At a switch it replays the most recent 64 or fewer delivered frames to initialize the chosen controller.

Three independent fixed-parameter populations and three populations with a neural correction train on the same five rival identities. Each seed range is disjoint. The optional network reads relative motion, pressure in both directions, health, arena position and elapsed observed time. It uses six hidden units to adjust four values. Those values are the desired range, lateral movement, response to predicted danger and trust in the pilot's command. The parameters evolve by mutation and recombination. The stripped control preserves every other parameter of its trained counterpart.

Each generation includes the frozen Windrose control. All proposals see both seats of the same starts. A shortlist including the control and an incumbent receives a fresh set of starts. Every fifth challenge is reserved for Windrose and another for uniform sampling. One slot in five draws a recent elite when available. Remaining draws favor difficult opponents with weight 0.15 plus the square of one minus recent score. The score estimate is updated after the longer comparison. This is a small adaptation of [prioritized fictitious self-play](https://www.nature.com/articles/s41586-019-1724-z).

Search fitness combines terminal outcome and a bounded remaining health difference. The final rank gives 20% weight to performance against the worst quarter of opponents sampled. The later qualification recipe uses only game points and weights its weakest rival at 15%. It reverts to Windrose if either the overall score or conservative rank fails to improve. Five further opponents are reserved for subsequent evaluation.

## Reproduction

From `rikhil/` after [setup](../../README.md#setup), reconstruct all 12 runs and the two paired comparisons with

```sh
node --test --test-concurrency=1 test/gyre.test.js
node season7/gyre/selection.js report pilot gaptest
```

The pilot has 3,264 training games. The six small smoke runs add 456 and the two comparisons add 3,280. To repeat in a disposable checkout with fresh output paths, use

```sh
export S4_MAX_WORKERS=2
node season7/gyre/recipe.js run smoke 0 6
node season7/gyre/recipe.js save smoke 0 6
node season7/gyre/recipe.js run pilot 0 6
node season7/gyre/recipe.js save pilot 0 6
node season7/gyre/selection.js run pilot gaptest
```

The larger recipe uses three restarts of each variant, 30 generations, 22 proposals and six shortlisted policies. Run `node season7/gyre/recipe.js show train 0 18` to inspect all 319,680 planned games without launching. Replace `show` with `run` to train locally. The launcher also accepts a bounded subset of indices. Each complete generation can resume after interruption. The audit rebuilds the random draws, proposals, elite history, opponent sampling and match counts from the saved rows.

## Replaying the larger runs

All 18 runs completed. Every generation's proposals and selected state are checked against stored digests. The 540 generations contain **319,680 training games** and 244,304,939 ticks. The counts below exclude the qualification panels.

| Delivery | Independent runs | Games | Simulated ticks |
| --- | ---: | ---: | ---: |
| Regular | 6 | 106,560 | 101,297,937 |
| Two-tick | 6 | 106,560 | 73,453,404 |
| Irregular | 6 | 106,560 | 69,553,598 |

Use `node season7/gyre/recipe.js show train 0 18` for the schedule. In a clean results directory, `S4_MAX_WORKERS=1 node season7/gyre/recipe.js run train 0 18` reproduces training. Follow with `node season7/gyre/recipe.js save train 0 18` to validate and archive all 18 histories.

The first six full-rate runs include 106,560 training games over 180 generations. The candidates enter a separate 12,000-game qualification panel against the training roster. Their within-generation scores are selection statistics. They cannot establish an improvement against new opponents.

The first audit failed because the same JavaScript random draws gave slightly different values for sine and logarithm intermediates on two builds of Node 26.5. [The sampler](gaussian.js) implements the parts of fdlibm used for the Box–Muller transform. The smoke and pilot recipes reproduce the original fused arithmetic. The larger jobs use separate multiplication and addition. Each generation still has to match both its proposal digest and its selected state digest exactly. Only the sampler uses this arithmetic. Physics and policy inference still use ordinary JavaScript math.

Verify the saved populations and inspect the qualification panel.

```sh
node --test --test-concurrency=1 test/gyre.test.js
node season7/gyre/selection.js show trainregular
```

## Full-rate qualification

After 106,560 games of training, the six leading policies and the three controls with learned corrections removed joined Windrose on [12,000 new games](http://127.0.0.1:8765/studies.html?study=gyreregular). All ten policies played the same 600 new starts in both seats across five settings and five training opponents. The horizon was 1,500 ticks and draws counted for half. The six-unit network can adjust the desired distance, lateral pressure, avoidance and trust in the pilot from 12 visual inputs.

| Policy | Wins / losses / draws | Score | Difference from Windrose in points with 95% interval |
|---|---:|---:|---:|
| Windrose | 365 / 356 / 479 | 50.38% | Reference |
| Fixed2 | 392 / 229 / 579 | 56.79% | +6.42 [4.00, 8.88] |
| Dynamic2 | 469 / 262 / 469 | 58.63% | +8.25 [5.50, 10.88] |
| Stripped2 | 477 / 713 / 10 | 40.17% | −10.21 [−13.25, −7.21] |

Dynamic2 had the highest score and the best score against its weakest opponent, 53.33%. Its gain over Stripped2 was 18.46 points [15.42, 21.67]. Removing the jointly tuned correction made this setting much riskier. Against Fixed2, which was tuned independently, the gain was only 1.83 points [−0.92, 4.46]. This panel selected the winner. The intervals are unadjusted for selection and use the paired bootstrap within opponent and setting.

Run `node season7/gyre/selection.js report trainregular` to reconstruct all ten standings. In a clean results directory, `node season7/gyre/selection.js run trainregular` replays every game. [The build transfer recipe](cross.js) moves the winning settings onto Variable and keeps the five opponents reserved for the combined qualification separate.

## Six different mirror builds

[Gear transfer](cross.js) puts Dynamic2 into the Variable pilot. Static uses Fixed2, the result of a separate parameter search without a network. Stripped keeps the settings optimized alongside Dynamic2 and removes just the learned movement correction. Each faced six unfamiliar opponents in both seats, eight starts per cell, five full-rate settings and a 1,500-tick limit.

| Agent | Wins | Losses | Draws | Score | Difference from Variable in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Variable | 83 | 94 | 303 | 48.85% | Reference |
| Gyre | 118 | 99 | 263 | 51.98% | +3.13 [−0.42, +6.46] |
| Static | 64 | 54 | 362 | 51.04% | +2.19 [−0.83, +5.21] |
| Stripped | 152 | 259 | 69 | 38.85% | −10.00 [−14.27, −5.94] |

The strongest transfer gain was against the speed-six pilot. Gyre scored seven fewer points than Variable in 80 games against the speed-zero controller. The row with the most outright wins also had by far the most losses. The settings fitted with the network depended on it, while independently trained static settings remained competitive.

```sh
S4_MAX_WORKERS=1 node season7/gyre/cross.js run regulargear
```

## Twelve builds at two speeds

The [larger transfer panel](http://127.0.0.1:8765/studies.html?study=gyrepool) tested the same full-rate champion with two equipped builds. Every controller faced both seats on 20 layouts per setting against 12 pilots in five settings. The 9,600 games took 13,118,462 ticks. Each score weights the 12 pilots equally. Five speed points leave two extra points for durability. Base5 and Gyre5 use this build without Trim.

| Controller | Wins | Losses | Draws | Score | Gain over same-speed control in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Variable | 497 | 516 | 1,387 | 49.60% | Reference at 7 |
| Gyre | 569 | 562 | 1,269 | 50.15% | +0.54 [−1.17, +2.17] |
| Base5 | 153 | 177 | 2,070 | 49.50% | Reference at 5 |
| Gyre5 | 199 | 162 | 2,039 | 50.77% | +1.27 [+0.23, +2.27] |

At speed five, Gyre won 46 more games and lost 15 fewer. The high draw rate and the related opponent policies limit what we can infer about other matchups. At speed seven, the extra wins came with 46 additional losses. The two estimates alone do not establish that the improvement depends on speed.

Run `S4_MAX_WORKERS=1 S4_WORKERS=1 node season7/gyre/cross.js run gearpool` in a clean results directory to regenerate the records.

## Does the specialist change other matchups?

With [irregular and two-tick delivery](http://127.0.0.1:8765/studies.html?study=gyreinterval), Variable and Gyre produced identical outcome, duration and final health records in all 1,296 mirror games per bot. This covers six different opposing builds, nine settings and 12 starts per cell in both seats. Reproduce with `S4_MAX_WORKERS=1 node season7/gyre/cross.js run interval`.

In the [48-class check](http://127.0.0.1:8765/studies.html?study=gyreoffclass) the two controllers produced identical outcomes, ticks and final health in all 5,264 games each outside the Spread Shot matchup. The test used the usual roster with School at Factory and Haven 2 at Spread Shot, 14 settings and both seats on four starts per cell. The two controllers differed in 40 terminal records against Haven 2, with 22 changes in outcome. Gyre gained 1.5 points over 5,376 games per bot, a change of +0.03 percentage points [−0.05, +0.10]. Reproduce with `S4_MAX_WORKERS=1 node season7/gyre/cross.js run offclass`.

## Held-out mirror comparison

[Gyre against five different pilots](http://127.0.0.1:8765/studies.html?study=gyreconfirm&reference=Stripped) tests the selected controller across 14 conditions. These opponents were excluded from the Gyre search and qualification. Each actor played 24 starts per setting and opponent in both seats, totaling 3,360 games per actor. Draws receive half credit.

| Actor | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Windrose | 2,166 | 383 | 811 | 70.16% |
| Stripped | 2,344 | 62 | 954 | 70.68% |
| Gyre | 2,306 | 371 | 683 | 74.15% |

Gyre gained 3.47 points [2.49, 4.46] against Stripped, which keeps its evolved settings and removes its neural movement corrections. The correction gave up 38 wins and avoided 271 losses. Against Windrose the gain was 3.99 points [2.41, 5.57]. Intervals resample starts within each condition and opponent, keeping both seats together. This is a test of a selected component on its original build.

```sh
node season7/gyre/selection.js report trainconfirm
S4_WORKERS=1 S4_MAX_WORKERS=1 node season7/gyre/selection.js run trainconfirm
```
