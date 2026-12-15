# Lagoon · trading projectile speed for durability

**Keep Lagoon as a candidate alongside Vortex.** Its speed-two build and online aim correction gained 4.02 percentage points [2.28, 5.85] on new starts against familiar opponents. The gain disappeared against 21 fresh training-league actors, where Lagoon scored 0.26 points below Vortex [−1.79, 1.26]. It lost fewer games in both panels. Slow builds alone gave up many wins for draws on fresh policies.

## Builds and inference

Start from [Vortex](../../models/vortex.json) each time. [build.js](build.js) changes the Spread Shot stat allocation in both Arc and its immediate pilot, preserving the underlying specialist weights. The equipped speed is available to the existing Trim and Luff logic. Select exactly one build before play, with no opponent lookup. Each controller sees only its own delivered camera, the arena side and the chosen build.

| Name | Movement | Reload, damage, penetration | Projectile speed | Body damage | Health | Regen |
|---|---:|---:|---:|---:|---:|---:|
| Vortex | 0 | 7, 7, 7 | 5 | 4 | 3 | 0 |
| Two and Lagoon | 0 | 7, 7, 7 | 2 | 6 | 4 | 0 |
| One | 0 | 7, 7, 7 | 1 | 6 | 5 | 0 |
| Zero | 0 | 7, 7, 7 | 0 | 7 | 5 | 0 |

Use the following from a module in this directory. The pilot must be newly instantiated for each game.

```js
import {createAgent} from '../../season4/agents.js'
import {read} from '../../season6/common.js'
import {builds} from './build.js'
import {createLagoon} from './index.js'
const parameters = read('season7/lagoon/local.json').selected
export const build = builds.Two.build
export const make = side => createLagoon(parameters, side, createAgent(builds.Two, side))
```

Lagoon learns target motion online. For a visible target, estimate the arrival times of speed-five and speed-two shots at the current range. Record the current tangential velocity and observe the target again at the two estimated arrival times, rejecting missing frames with more than three ticks of slippage. Regress the actual extra lateral displacement onto the constant-velocity projection, with exponential forgetting and a starting coefficient of 0.4. This coefficient may turn negative when the target tends to reverse. Use it to modify the pilot's aim by up to 0.24 radians. Corrections begin after 48 ticks and stop on recognition of an opposing Spread Shot fan. Recognition can be late or absent with irregular frames, so some mirror trajectories change.

A visible square Factory body uses the Forecast correction. A circular body uses Press, which combines a smaller aim change with movement toward a 340-pixel gap when own health exceeds 42% and more than 60 ticks have elapsed since a health drop greater than 1.5 percentage points. The push is stronger when the direction of extrapolation is uncertain. No changes are made with an invisible target.

## Development

The 640-game build screen used two fresh starts per opponent and condition, swapping seats, in center, sampled, burst and jitter. Vortex scored 74.06%, Zero 75.63%, One 76.25% and Two 76.88%. Advance the two top slower builds. For the adaptive screen, take the top slower build and compare six corrections to its plain pilot on 180 games each. The new starts cover School, first-wave Factory, Penta Shot, Triplet, Auto 5 and Twin in center, open, sampled, burst and jitter. Select separately by body shape. Penalize each loss by an extra 0.15 and require an improvement of at least 0.02 in this utility. Forecast scored 80.00% versus 75.83% on 60 Factory games, and Press scored 95.00% versus 90.00% on 120 circular-body games. These selections are optimistic. The frozen [parameters and selection table](local.json) were unchanged in both confirmations.

## Fresh starts against the original opponents

Four starts per opponent and setting with both seats across 14 conditions yield 1,120 duels per arm. The three mirrors are Vortex, Rapid 5 and Haven 2. Factory combines School and first-wave Factory. The other five first-wave pilots are Penta Shot, Triplet, Auto 5, Twin and Rocketeer.

| Player | Wins/draws/losses | Score | Change from Vortex, points with 95% interval |
|---|---:|---:|---:|
| Vortex | 782/178/160 | 77.77% | — |
| Two | 789/231/100 | 80.76% | +2.99 [1.38, 4.69] |
| One | 786/239/95 | 80.85% | +3.08 [1.25, 4.91] |
| Lagoon | 809/214/97 | 81.79% | +4.02 [2.28, 5.85] |

Lagoon reduced losses by tick 350 from 54 to six. Relative to plain Two its score change was +1.03 points [−0.36, 2.46]. The additional gain from online correction remains uncertain. One and Two were also close. One had 63.75% against irregular mirrors versus 50.83% for Vortex but scored 61.98% on two-tick mirrors versus 67.71% for Vortex.

| Group | Cases per arm | Vortex | Two | One | Lagoon |
|---|---:|---:|---:|---:|---:|
| Mirrors | 336 | 55.65% | 58.78% | 58.48% | 60.42% |
| Factory | 224 | 76.34% | 82.59% | 81.70% | 83.48% |
| Other | 560 | 91.61% | 93.21% | 93.93% | 93.93% |
| Full rate | 400 | 73.75% | 75.63% | 76.63% | 77.63% |
| Two-tick | 320 | 84.06% | 87.03% | 83.59% | 87.50% |
| Irregular | 400 | 76.75% | 80.88% | 82.88% | 81.38% |

## Fresh opponents

Sample only the public development function trainingLines() in [sundial/pressure.js](../sundial/pressure.js). Select in archive order up to four Spread Shot and four Factory lines, and at most two per remaining class. [Line hashes](lines.json) fix the 21 actors across nine classes. Each plays three new starts in each of open, clean, sampled, near, burst and loss, swapping seats. The resulting 756 duels per arm are opponent-weighted. This separate panel asks whether the same frozen model travels to new opponents.

| Player | Wins/draws/losses | Score | Change from Vortex, points with 95% interval |
|---|---:|---:|---:|
| Vortex | 617/86/53 | 87.30% | — |
| Two | 561/158/37 | 84.66% | −2.65 [−4.23, −1.12] |
| One | 557/169/30 | 84.85% | −2.45 [−4.03, −0.86] |
| Lagoon | 594/128/34 | 87.04% | −0.26 [−1.79, 1.26] |

Compared to plain Two, Lagoon recovered 2.38 points [1.12, 3.64], converting 59 draws to wins and five draws to losses. Compared to Vortex it lost 19 fewer games, a loss-rate difference of −2.51 points [−3.84, −1.19]. It also won 23 fewer games. Mirrors fell from 85.07% to 79.51%, including a drop from 84.38% to 68.75% on 48 two-tick mirror games. Factory went from 89.58% to 90.28%, and the other classes went from 87.29% to 88.35%.

## Measurement

The study completed 9,404 duels and 6,232,078 ticks. Median [CPU time](cost.json) over eight rounds replaying 6,324 identical Vortex frames was 166.39 µs/frame for Vortex, 173.45 for Two, 172.15 for One and 176.92 for Lagoon. Timing and test replays are excluded from the game ledger.

All games end at elimination or 1,500 ticks. Score gives one point for a win and half a point for a draw. [Paired results](report.json) use 4,000 bootstrap resamples of starts within each opponent and condition, keeping seats together. These pointwise intervals are conditional on the panel and do not cover selection among all possible opponents. Interpret subgroups descriptively. The paired grids use reference rows and candidate columns, both ordered win/draw/loss. The per-game third field counts uses of the outermost correction, meaning Arc for plain players and the new adjustment for adaptive players. It measures different operations between these two groups.

## Reproduce

From rikhil/ run `sh season7/lagoon/recipe.sh`. This regenerates all data and timings in place and runs tests with one CPU worker. All schedules, timing and bootstrap seeds fall in 2145500000–2145999999. The [ledger](ledger.json) counts study simulations only. Tests check the fitted configuration, delayed-label handling, seed separation, roster hashes, records, totals and direct deterministic replays from each stage.
