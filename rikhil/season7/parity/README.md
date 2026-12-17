# Series 7 camera and input checks

Run from `rikhil/` with the local simulation dependencies installed.

```sh
node --test --test-concurrency=2 test/parity.test.js test/episode.test.js
node season7/parity/study.js
node season7/parity/native.js
```

The final command also needs the adjacent `danny/booster/sim/src` checkout. These are offline checks. They neither listen on a port nor connect to a game. The optional sibling probe compiles its source into memory and writes no changes to it.

## Local replay

`headless.js` extracts the upstream build and room factory from `arena/server.js`, injects a test-only inspection method, and substitutes a manual clock and in-memory log. Source markers fail explicitly if the factory moves. The real upstream client consumes spawn and input packets. The opponent uses its camera, while the human seat receives a repeatable movement and firing sequence.

`pair.js` runs a second, independent controller in the episode worker. Both sides use the 3,000-unit arena with no shapes, a level 45 Penta human and matching final placements. The arena creates the round **after** the server camera pass. In a fresh room, server tick 2 corresponds to episode tick 0. The round timer includes the 40 ms setup tick. The comparison normalizes the camera timestamp only. Each controller still receives its own clock.

| Opponent | Live camera frames, both seats | Knockouts by step 150 | Frames differing under sibling sensor | Extra objects under sibling sensor |
| --- | ---: | ---: | ---: | ---: |
| Kestrel | 548 | 4 | 206 | 712 |
| Orbit | 660 | 3 | 234 | 393 |
| Atlas | 630 | 3 | 227 | 424 |
| Citadel adaptive | 920 | 3 | 441 | 861 |
| Total | 2,758 | 13 | 1,108 | 2,390 |

Across seeds 910000001–910000004 for each build, the local arena and episode matched on both cameras, actor commands, input flags, mouse coordinates, positions, health and build state. All 13 finishes matched on health fractions and round duration. Three games were still active at the 150-step cutoff. The two rightmost columns refer to the separate comparison below.

Two startup bugs emerged during replay.

* The camera actor had been called on the placement tick, before the new view existed. At seed 910000001 Kestrel acted on an empty list at grid (0, 0). It now waits for the next camera update, with held bot input cleared between rounds.
* Re-equipping the bot after stat assignment changed the floating-point firing cycle enough to produce the first automated volley one tick early. For Citadel the two cycle values were 23.97926592288755 and 23.979265922887546. Fresh bots keep their spawn equipment. Surviving bots rebuild the firing cycle before reapplying reload stats. Tests exercise both the human respawn path and the 50-tick restart after the bot dies.

## Timing

Step zero is the first clean view. The local probe sends a movement command without firing. It queues already encoded packets against the original camera and skips every fifth sample. The actual room adds no artificial delay. The sibling probe runs its scripted controller queue in a separate native duel, sampling on ticks 0, 2, 4 and 6.

| Path | Input delay | View delay | First decision | First command applied | First position change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Local packet | 0 | 0 | 0 | 1 | 3 |
| Local packet | 2 | 0 | 0 | 3 | 5 |
| Local packet | 0 | 2 | 2 | 3 | 5 |
| Local packet | 2 | 3 | 3 | 6 | 8 |
| Sibling scripted | 0 | 0 | 0 | 1 | 2 |
| Sibling scripted | 2 | 0 | 0 | 3 | 4 |

The upstream client forms movement from previous flags before handling new packets. The sibling applies normalized movement directly when due. Its camera adapter also lacks the alternate button and keeps full-precision world aim. Local packets encode a float32 target and the client clips it to the receiving camera. For example, the native test's first x target was −1461.3177152314533, which rounds to −1461.3177490234375 in float32.

## Sibling sensor

`native.js` applies the sibling's `Headless/External.ts` sensor to the **same local world** at each observation. This isolates what is visible from differences in game state. Every metadata field matched, including grid, stats and rounded health. Object multisets differed on 40.2% of observations. All differences were extra objects seen by the sibling, with no ordering-only differences. The sibling scans the full entity list, while the local camera uses the upstream visibility pass before applying the screen crop. Filtering by object identity and spawn tick confirmed every missing object was new on that tick. The local camera did see 31 new object instances in the Citadel sample, so discarding every new object would overcorrect.

Keep packet and scripted results separate. For closer transfer tests, use the upstream visibility pass, hold movement one additional tick, and apply float32 aim with delivery-time clipping. Keep the original native measurements alongside those diagnostics. These checks cover local camera actors and specific starts. They exclude the direct Booster, browser rendering, network jitter and official game behavior. In particular the local sensor uses internal positions before rounding screen coordinates, while the upstream wire encoder sends integer world positions and float32 camera coordinates.
