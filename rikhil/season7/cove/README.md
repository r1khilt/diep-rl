# Cove · sustained responses to Factory escorts

**Keep the original pilots.** Cove changed movement in 222 of 448 primary games. It converted 14 losses to wins but reversed 15 wins to losses. On new training-league pilots the net change was also close to zero. Forecast hurt transfer to new opponents and the speed-one build.

| Panel | Cases per arm | Baseline | Cove | Forecast | Cove change, points with 95% interval |
|---|---:|---:|---:|---:|---:|
| New starts, speed two | 448 | 81.03% | 80.80% | 79.46% | −0.22 [−2.23, 2.01] |
| Four new opponents, speed two | 560 | 92.23% | 92.14% | 90.18% | −0.09 [−1.34, 1.16] |
| Second build, speed one | 336 | 85.71% | 85.71% | 81.55% | 0.00 [−1.49, 1.79] |

On irregular delivery in the first panel, Two won 146 of 160, Cove won 144 and Forecast won 148. Forecast fell 2.05 points [−3.93, −0.18] on the full transfer panel and 4.17 [−7.14, −0.89] on the second build. In 120 separate ablation cases, the adaptive and fixed maneuvers each won 101 games versus 102 for Two. Online escort predictions lost 1.67 points versus coasting [−7.50, 4.17]. The online body forecast lost 0.83 versus fixed lead [−5.83, 4.17]. Neither candidate intervened in the 112 non-Factory controls.

[Timing](cost.json) over nine rounds on the same 5,070 delivered frames gave median CPU costs of 42.25 µs/frame for Two, 43.64 for Cove and 45.11 for Forecast. The completed study totals 11,824 simulated duels and 3,843,333 ticks. Two interrupted attempts to start the combination trial after screening uncovered a disabled-feedback bug. Those attempts are excluded. The fix initializes disabled feedback to null, and the study includes the complete rerun.

## What the controllers observe

The primary pilot is [Two](../lagoon/build.js), a Vortex Spread Shot with projectile speed two and stats [0,7,7,7,2,6,4,0]. The second build, One, has speed one with [0,7,7,7,1,6,5,0]. Keep the selected build for the whole episode. The camera must show a hostile square of radius 31 and a hostile round escort of radius 17 in the same frame before any changes. The unmodified pilot continues to run throughout. Neither player sees the other's identity or health, a layout label, a seat, a deadline or simulator state.

The [probe](probe.json) records sparse camera samples at 24-tick intervals and on large health drops. In 96 baseline duels, the 20 losses averaged 446 ticks versus 303 in the 76 wins. In the middle third of each trajectory, sampled separation averaged 685 pixels for losses and 526 for wins. The lost chases had more escorts in view. Sampling is conditional on visibility and damage. These observations motivated the trials.

## Sustained steering

[Cove](index.js) tracks the opposing body and estimates the local mass and lateral offset of the escort pack. When escort pressure crosses a threshold and there is room to maneuver, it may sweep to one side or keep closing. A sweep ends early near the body. Between decisions the pilot moves toward a point projected along the observed Factory trajectory, accounting for wall limits. Aim stays under the original controller.

The [online controller](response.js) revisits the choice throughout a chase. At the next opportunity it credits the preceding maneuver for closing distance, with a penalty of 3.4 times lost health fraction. Discounted per-action estimates, priors and an exploration bonus decide which relative direction to use next. State resets every game. The controller uses only camera observations for these updates. Despite the reward proxy, policy selection uses actual game outcomes.

The first movement screen tried nine settings against the same starts. The best had 43 wins from 64 games versus 42 for Two. Starting from three promising maneuvers, [evolution](evolve.js) retained three elites and generated six children per generation, with a separate pilot control. Six generations used 32 matched cases each, for 1,920 duels. Terminal result gets up to a 12% signed bonus for earlier finishes. Seven unique nominees advanced.

## Other approaches

* [Escort tracking](braid.js) matches individual circles across delivered frames, learning which of three motion models best predicted the next visible position near impact time. It looks for a tightly aligned group. A screen compared six variants alongside the seven movement finalists. A subsequent 144-game check compared the two winners, their combination and two ablations. Two had 96 wins, one draw and 47 losses. Movement alone had 97 wins, escort aim had 84 and combining them had 88. Movement advanced as [local.json](local.json).
* [Sprint](sprint.js) tried using the movement impulse from selected wing launches to help close a sustained gap. The best variant won 61 of 96 versus 65 for Two. None advanced.
* [Forecast](path.js) tracks the Factory itself. It blends six different persistence estimates for future motion, using delayed errors in the lateral direction. Separate estimates track targets near walls and in the open. The camera-based phase clock determines likely wing timing. On the 96-game screen, two variants tied at 66 wins against 64 for Two. The first of the tied variants, [paths[3]](trials.js), advanced as a separate challenger, changing only the center and two innermost wing groups. These screen results include selection effects.

## Confirmation design

Every condition uses new starts and both seats. All regular and delayed conditions use the [Polar definitions](../polar/bench.js). The main opponent pair is School and the Champion Quay training actor. The other four Factory training lines were reserved for transfer. Only [trainingLines()](../sundial/pressure.js) supplies league policies. Actor hashes are in the ledger.

* The primary comparison uses eight starts per opponent and condition across all 14 conditions.
* Transfer uses five starts per condition for each of the four new opponents with the same build.
* The speed-one check uses four starts per condition against School, Champion and League.
* The separate ablation uses five starts across six conditions against School and Champion. It disables online maneuver credit, escort tracking updates or body forecast updates in turn, and compares the original combined movement and escort aim.
* Controls cover four conditions with ordinary non-Factory opponents including Vortex. A zero change count here is evidence on only this panel.

Score gives one point per win and half per draw. Games have a 1,500-tick limit. [Results](report.json) include score and loss-rate changes with 4,000 paired bootstrap samples of starts, keeping both seats together within each opponent and condition. The intervals describe the fixed panel, with no multiplicity correction. Single-condition and opponent cuts are exploratory. A grid's rows index the reference outcome and columns the challenger in win, draw, loss order. The third field in raw game records counts calls that changed the command at the outer layer. For an unwrapped pilot this refers to Arc, and combined interventions can change both movement and aim.

## Reproduction

From rikhil/ run `sh season7/cove/recipe.sh`. This rewrites the study records in place with a single local worker. [The ledger](ledger.json) counts completed study batches, excluding timing, tests and interrupted retries. All seeds used by the schedules, mutations, timing and bootstrap are in 1796500000–1796999999. To wrap a fresh pilot, call `createCove(config,side,pilot,speed)` from index.js. Use the selected local.json for steering, or the third arm of repeat.json for Forecast.
