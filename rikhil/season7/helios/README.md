# Helios combines camera-based specialists

The controller commits to one level-45 Spread Shot build before the round. The ordinary build uses two points in projectile speed, six in body damage and four in health. The Five variants use five, four and three respectively. Both spend seven each on reload, damage and penetration. No strategy has access to the rival's identity, simulator positions, the chosen feed or a timing label.

## How well does it travel?

The primary simulator's [18-opponent screen](../../dashboard/studies.html?study=heliospreview) included six Spread Shot mirrors, three settings that restricted only the challenger and seven symmetric settings. Helios won 498, drew 78 and lost 144 for a 74.58% score. VegaWide scored 71.53% and Strand 56.88%. These selected opponents make this a development comparison.

In the [second simulator](../../dashboard/studies.html?study=heliosfieldnative) each controller played 576 games against 48 fixed classes per camera convention. Press and Strand both lost 25 native and 26 settled games. Press converted three additional draws on each feed. That is a 0.26-point difference on the same layouts, too small to establish a clear advantage. Monte won four fewer games than Press on each feed. A draw is worth half a win.

Against [48 evolving training opponents](../../dashboard/studies.html?study=heliosleaguenative) on the second simulator, Press scored 88.54% against Strand's 86.89% over 576 games each. The paired gain was 1.65 points with a 95% interval from 0.43 to 2.87 points over starts. Five scored 88.72%. The [settled camera](../../dashboard/studies.html?study=heliosleaguesettled) produced scores of 88.28% for Press, 86.63% for Strand and 89.15% for Five. Both camera conventions use the same layouts, so these results share sources of variation.

## Generated opponents and camera timing

On [48 generated opponents](change.json) across ten timing and arena settings, Helios scored 95.86%. VegaWide scored 92.56% and Strand scored 72.77%. Each played 4,800 games. These settings include three handicaps that affect only the candidate. The 23.09-point lead over Strand has a paired 95% interval from 22.48 to 23.70 points.

In the [full-rate control](control.json) Helios and Strand each won 2,759, drew 48 and lost 73. Applying the correction on every feed raised the score from 96.63% to 97.71%. The regular and mixed schedules use separate starts, so compare the pilots within each schedule.

## Play locally

Run `npm run arena` from `rikhil/`. The [directory](http://127.0.0.1:8090/bots/) lists every local opponent.

| Room | Human | Bot |
| --- | --- | --- |
| [Helios](http://127.0.0.1:8090/play/helios/) | Speed five | Speed two with Guard against fast mirrors |
| [Helios Press](http://127.0.0.1:8090/play/heliospress/) | Speed two | Speed two with an aggressive approach when eligible |
| [Helios Tree](http://127.0.0.1:8090/play/heliostree/) | Penta Shot | Speed two with 20% dropped frames and four ticks of input delay |
| [Helios Five](http://127.0.0.1:8090/play/heliosfive/) | Speed five | Speed five with alternate frames and five ticks of input delay |

From the same directory, run `npm run duel -- 2007500025 Triplet arenaLoss 0 60 HeliosTree` to replay a selected win at 33.48 seconds. With AsterAim as the last argument, the bot loses at 43.28 seconds.

## What changes during a duel

The camera tick spacing and observed launch angles determine which corrections are eligible. Aster adjusts aim on regular two-tick streams. On streams with gaps, Helios uses the existing recurrent object forecast and the Lyra blending rule. The Tree variant estimates a distribution of execution times from a fitted decision tree. Both versions use the physical map boundary. They stop the irregular correction on recognizing a Spread Shot fan or a Factory minion.

At speed two, Guard can change movement against a fast mirror. Two controls substitute the constant Press action and the small Quasar Monte policy. At speed five, Selene chooses the aim angle on stable odd delays against a mirror. Bearing handles slower mirrors on irregular feeds. The controller reuses the frozen networks and selects these skills with fixed eligibility rules. There was no end-to-end retraining of the combined policy.

## First checks

Each test uses 12 opponents and two starts in both seats for each of three conditions, or 144 games per pilot. Draws count for half a point.

| Policy | Gaps and losses, W / D / L | Score |
| --- | ---: | ---: |
| AsterAim | 126 / 1 / 17 | 87.85% |
| Helios without irregular aim | 126 / 1 / 17 | 87.85% |
| Helios with nominal boundary | 124 / 4 / 16 | 87.50% |
| Helios | 132 / 4 / 8 | 93.06% |
| Helios Tree | 135 / 2 / 7 | 94.44% |

Helios gained 5.21 percentage points over AsterAim [2.43, 7.99] when resampling paired starts. Resampling opponents widened this to [−0.35, 13.89]. Tree gained 6.60 points [3.13, 9.72] on the same panel. These estimates are exploratory. Only the arenaLoss setting handicaps the bot alone. The other two settings affect both sides.

On three full-rate conditions, Helios exactly matched Strand at 89.93% and Helios Five matched Lumen at 88.54%. Allowing the irregular aim rule to operate on full-rate feeds gave 91.32% and 90.97%, with both paired intervals including a tie.

The timing test replayed 18,549 identical frames in five measured rounds. Median CPU times per delivered frame were 123 µs for Strand, 151 for Lumen, 170 for VegaWide, 213 for Helios, 233 for Helios Five and 219 for Helios Monte. See [the measurements](cost.json) for the per-pass values. It excludes simulator time.

## Mirrors and partial observations

On six Spread Shot rivals the Press variant went 61 / 29 / 6 across 96 matches. Monte scored 77.08% and Press 78.65%, compared with 67.71% for AsterAim. The breakdown explains where the improvement came from.

| Setting | AsterAim W / D / L | Helios Press W / D / L | Helios Monte W / D / L |
| --- | ---: | ---: | ---: |
| Full-rate arena | 5 / 19 / 0 | 5 / 18 / 1 | 4 / 19 / 1 |
| Alternate frames, two-tick delay | 8 / 11 / 5 | 17 / 3 / 4 | 18 / 3 / 3 |
| Dropped frames | 5 / 16 / 3 | 15 / 8 / 1 | 14 / 6 / 4 |
| Alternate frames, five-tick delay | 24 / 0 / 0 | 24 / 0 / 0 | 24 / 0 / 0 |

The full-rate mirror remains a weakness. A second simulator supplied 32 games per arm on each of two camera implementations. Press and Monte scored 68.75% on both, compared with 59.38% for Strand. The two implementations share starting positions. This is a small compatibility check, and neither simulator establishes performance on the live game.

Against 14 evolving mirrors at speed five, Helios Five scored 84.82% over 224 games compared with 81.70% for AsterAimFive. Disabling irregular aim improved that to 86.16%. The Watch variants therefore suspend irregular aim on the first credible pair of side projectiles and a center projectile. This warning alone cannot activate the mirror controller. In a separate 216-game check against 12 other classes the warning preserved every result. With the Tree forecast two games changed in timing or remaining health.

Across 252 games per pilot on those 14 mirrors with jitter, bursts and one-sided drops, Watch raised the speed-five score from 64.68% to 65.87% and lowered the speed-two score from 70.83% to 69.64%. Disabling irregular aim entirely scored 66.27% and 70.04% respectively. These mixed results leave the default Helios gates unchanged.

## Longer mirrors in the sibling simulator

Each candidate faced Haven2, Vortex, Strand, Press, Monte and Five over 24 starts from both seats. The 3,000-tick limit allows more time to break a stalemate. The native and settled camera passes produced the same aggregate scores on the same 288 cases per candidate.

| Pilot | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Strand | 72 | 113 | 103 | 44.62% |
| Helios Press | 197 | 46 | 45 | 76.39% |
| Helios Monte | 188 | 66 | 34 | 76.74% |
| Helios Five | 93 | 46 | 149 | 40.28% |

Press won nine more games than Monte and lost eleven more, leaving the two one point apart over 288 games. The [Azimuth study](../azimuth/) tests another build against Press directly.

## Reproduce

Node 26.5 can load all models from this checkout. Run the last two commands in a clean checkout to repeat the games and timing.

```sh
node season7/helios/recipe.js report aim cadence five pair other watch preview change control
node season7/helios/away.js report trial Strand HeliosPress HeliosMonte Helios HeliosFive
node season7/helios/away.js report field Strand HeliosPress HeliosMonte HeliosFive
node season7/helios/away.js report league Strand HeliosPress HeliosMonte HeliosFive
node season7/helios/away.js report duel Strand HeliosPress HeliosMonte HeliosFive
node --test --test-concurrency=1 test/helios.test.js
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/helios/recipe.js run aim cadence five pair other watch preview
node season7/helios/recipe.js cost
```

With the [sibling simulator](../plover/CIRRUS.md#second-simulator) installed, replace `report` with `run` in the away command to replay the same seats with one worker.
