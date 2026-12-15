# Harbor

**Use [Strict](strict.json) when timing can vary.** This version only activates after a friendly center round appears on the second observed tick and disables the override at the first gap. The ordinary and Steady variants had a serious weakness when observations were regularly spaced but delayed. Keep those variants for comparison.

[Harbor](local.json) is a camera-based aim correction for Summit. In 600 matched games per pilot against six Factory configurations, Harbor scored **94.3%** to Summit's **85.3%**. Open maps, walls, and repeated minion volleys motivated the experiment. Neither pilot received the opponent name, start seed, seat, transport settings or raw game state.

## Why Factory

The saved hard-panel snapshot available during development contained Kestrel results only. Kestrel lost 46 of 200 games against Formation, including 16 of 40 in the open layout. A separate 240-game check on Summit confirmed losses against both Formation (13/80) and Citadel (9/80). Summit lost none of the 80 games against Atlas, with 11 draws under lag. We therefore left Overlord behavior alone. Five open-layout loss traces showed Summit taking repeated small hits while following a fleeing Factory, often along a wall.

## Aim correction

[The controller](index.js) keeps feeding Summit its delivered camera frames. It requires a visible hostile square of radius 31 and at least one hostile round minion of radius 17 in the same frame. The selected version also requires at least 155 screen pixels of separation from the square. A square alone can belong to a Necromancer. This is a visual test and may misidentify an unusual combination of objects.

The controller estimates the next firing pair from its own recent visible rounds with the existing [phase estimator](../phase/lock.js). It matches minions across frames in camera-relative world coordinates and predicts where they and the Factory will be when the next rounds arrive. It tests both sides of each predicted target and the existing Summit aim. A candidate earns credit for how closely each barrel covers a target, with extra weight for nearby minions and a small preference for retaining the base aim. The pair can cover both the body and a minion or prioritize the nearer threat. The selected version preserves Summit's movement and primary button. Optional dodge and alternating lateral movement remain available for ablations.

## Development

All panels used both seats. The first screen tried six changes on 40 Formation games per pilot. Thin won 32, while Summit won 27, lost 12 and drew one. The strongest movement-only dodge lost 23. The second screen used 48 fresh games per pilot against Formation. Accurate won 42, Thin won 41 and Summit won 34. Four finalists faced 112 new games each against both Formation and Citadel. Thin won 101, lost nine and drew two, compared with Summit's 84 wins and 28 losses. The locked model uses Thin's settings. These three development panels account for 1,272 games. No settings were selected using the confirmation panel.

## Paired confirmation

[Results](paired.json) cover ten new starts per condition and both seats for each opponent, with a 1,500-tick cap. Each seed was reused across opponents and policies. A win scores one point and a draw half a point. The 95% intervals resample starts within each condition, keeping both seats and all opponents together. Counts are wins / losses / draws. Differences are in percentage points.

| Panel | Summit | Harbor | Change and interval |
| --- | ---: | ---: | ---: |
| Six Factory configurations | 510 / 86 / 4 | 566 / 34 / 0 | +9.0 [6.2, 11.9] |
| Formation and Citadel | 152 / 46 / 2 | 176 / 24 / 0 | +11.5 [5.8, 17.3] |
| Four held-out configurations | 358 / 40 / 2 | 390 / 10 / 0 | +7.8 [5.0, 10.8] |
| Formation | 73 / 26 / 1 | 85 / 15 / 0 | +11.5 [3.5, 20.0] |
| Citadel | 79 / 20 / 1 | 91 / 9 / 0 | +11.5 [4.0, 20.0] |
| Forge | 99 / 1 / 0 | 100 / 0 / 0 | +1.0 [0.0, 3.0] |
| Bastion | 82 / 18 / 0 | 97 / 3 / 0 | +15.0 [8.0, 22.0] |
| Quick | 83 / 16 / 1 | 94 / 6 / 0 | +10.5 [4.5, 17.0] |
| Sprint | 94 / 5 / 1 | 99 / 1 / 0 | +4.5 [1.0, 9.0] |
| Snow, Overlord control | 91 / 2 / 7 | 91 / 2 / 7 | 0.0 [0.0, 0.0] |

Quick and Sprint share logic with training opponents. Quick uses Citadel with 7/6/7/7/6/0/0/0 in server stat order. Sprint uses Formation with 7/5/7/7/7/0/0/0. Both are faster than Formation's 5/7/7/7/7/0/0/0. Forge comes from the elite panel and Bastion from the earlier Crush panel. These are four new configurations, with two new pilots. Harbor improved 68 individual Factory outcomes, worsened 12 and left 520 unchanged. All 100 Snow outcomes matched.

| Factory condition | Summit | Harbor | Change and interval |
| --- | ---: | ---: | ---: |
| Open | 92 / 26 / 2 | 108 / 12 / 0 | +12.5 [5.8, 20.0] |
| Standard | 100 / 20 / 0 | 113 / 7 / 0 | +10.8 [3.3, 20.0] |
| Arena | 106 / 14 / 0 | 120 / 0 / 0 | +11.7 [7.5, 15.8] |
| Lag | 112 / 7 / 1 | 115 / 5 / 0 | +2.1 [−4.2, 8.8] |
| Physics variation | 100 / 19 / 1 | 110 / 10 / 0 | +7.9 [2.5, 12.9] |

Lag produced the smallest estimated improvement, with four individual outcomes worsening. These are offline primary simulator results. They do not establish equivalent behavior on a live server or in another simulator.

## Delayed observations

A [128-game diagnostic](transport.json) against Formation and Citadel on the primary shape-rich spread map exposed a drawback. When decisions came every two ticks with two ticks of input delay, Harbor won 21 of 32 and Summit won 19. With two-tick delays both ways, jitter of up to two ticks and a target 20% loss rate in bursts, Harbor won only 15 of 32 while Summit won 23.

The [optional Steady model](steady.json) hands aim back to Summit after detecting irregular intervals between observations. It uses the existing camera clock. It cannot recover an intervention made before the first irregular gap. A [fresh 384-game comparison](steady-check.json) used 16 new paired starts per condition. Under burst loss Harbor scored 18 wins, 45 losses and one draw. Summit and Steady each had 28 wins and 36 losses, with some individual changes. Harbor's difference from Summit was −14.8 points [−25.0, −4.7]. Steady's was zero [−4.7, 4.7]. Under regular two-tick sampling, Harbor and Steady each won 51 of 64 while Summit won 48. The estimated gain of 4.7 points [−6.3, 17.2] remains uncertain.

The [constant-delay replay](fixed.json) showed a larger problem. With two ticks of delay each way the original Harbor won 3 of 40 to Summit's 22. With two ticks of view delay alone it won 2 to Summit's 21. A check for irregular frame gaps alone cannot detect either situation.

[Strict](strict.json) requires visible evidence of the on-time first volley before changing aim. On 120 new [opening replays](verify.json) against Formation and Citadel it matched the original Harbor on all 2,241 clean frames. It matched Summit on all observations in the other 96 openings, including every delayed, sampled and burst case. The stricter rule gives up any benefit from the sampled mode. Losing sight of the first center shot can also suppress a useful correction. This activation rule cannot detect every delivery change that occurs later in a match.

[Replaying Strict](strict-fixed.json) on exactly the original 40 fixed-delay and 40 view-only games recovered all of Summit's results. No paired game differed on result, duration or either final health value. The scores were 22/40 and 21/40 respectively.

On 18 fresh [clean starts](strict-check.json) in standard, arena and open conditions against Formation, Citadel and Quick, Strict won 96 of 108 to Summit's 84. The gain was 11.1 points [3.7, 18.5]. These starts did not overlap the earlier development or confirmation panels.

## Reproduction

Run from `rikhil/`. The first command checks the wrapper, the other legal classes' openings and agreement with the shared duel runner. The three development screens use separate seed blocks. The confirmation commands emit JSON to standard output, with progress on standard error.

```sh
node --test test/harbor.test.js
node season7/harbor/arena.js
node season7/harbor/trace.js
node season7/harbor/screen.js 1
node season7/harbor/screen.js 2
node season7/harbor/screen.js 3
node season7/harbor/evaluate.js
S4_MAX_WORKERS=2 node season7/harbor/transport.js
S4_MAX_WORKERS=2 node season7/harbor/transport.js steady
node season7/harbor/fixed.js
node season7/harbor/fixed.js strict
node season7/harbor/verify.js
node season7/harbor/evaluate.js season7/harbor/strict.json 928400000 6 standard,arena,open Formation,Citadel,Quick
S4_MAX_WORKERS=2 node season7/harbor/smoke.js
```

The confirmation accepts a model path, first seed, starts per mode, comma-separated modes, and comma-separated opponent names. Its result arrays iterate through conditions, starts, opponents and seats in that order. The default starts at 924000000. The configured range for these experiments is 920000000 through 929999999.

## Optional larger search

[Training](train.js) mutates aim weighting, lead, motion and timing around the frozen Summit. Each generation uses common starts against Formation, Citadel and two alternate builds, Dash and Flex. The top quarter and incumbent advance from 800-tick screening to a new 1,500-tick panel. Fitness weights overall score, the weakest matchup and a small final-health adjustment. Advancement weights the new panel 75% and screening 25%. This search is separate from the local model above.

```sh
S4_MAX_WORKERS=14 node season7/harbor/cloud.js harbor-fit 926000000 32 48 24 44
```

The five numeric arguments give the initial seed, generations, population, screening pairs and confirmation pairs. The adapter uses the primary simulator. It saves cumulative usage and generation history to `runs/s7/harbor-fit.json` and the last fully selected model to `runs/s7/harbor-fit-best.json`. It stops dispatching games after 3,795 seconds, with a hard cutoff at 3,800 seconds. Completed games in an unfinished generation contribute to usage. Selection only uses complete panels.
