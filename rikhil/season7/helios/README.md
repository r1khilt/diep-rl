# Helios combines camera-based specialists

The controller commits to one level-45 Spread Shot build before the round. The ordinary build uses two points in projectile speed, six in body damage and four in health. The Five variants use five, four and three respectively. Both spend seven each on reload, damage and penetration. No strategy has access to the rival's identity, simulator positions, the chosen feed or a timing label.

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

## Reproduce

Node 26.5 can load all models from this checkout. Run the last two commands in a clean checkout to repeat the games and timing.

```sh
node season7/helios/recipe.js report aim cadence
node --test --test-concurrency=1 test/helios.test.js
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/helios/recipe.js run aim cadence
node season7/helios/recipe.js cost
```
