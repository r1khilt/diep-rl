# Bastion · Factory counter for Aurora

**Against Balanced Quay, [Bastion](local.json) scored 81.8% versus [Aurora](../../models/aurora.json) at 70.1%.** The paired gain was 11.72 percentage points [4.95, 18.75] on 96 fresh starts in both seats. Both players sampled the camera every second tick and had two ticks of additional input delay. The finding applies to the simulator and this connection profile. The open-layout result by itself remains uncertain.

## Independent confirmation

The [study plan](protocol.md) separates the primary panel from controls and transfer. Numbers are wins, losses and draws at a 1,500-tick cap. Draws earn half a point. Paired 95% intervals resample 4,000 times by complete start within layout, preserving both seats and any shared opponents.

| Balanced Quay | Aurora | Bastion | Gain in percentage points |
| --- | ---: | ---: | ---: |
| Center, stride 2 + input 2 | 53–11–0 | 60–3–1 | +11.72 [1.56, 22.66] |
| Open, stride 2 + input 2 | 31–32–1 | 37–26–1 | +9.38 [−5.47, 23.44] |
| Arena, stride 2 + input 2 | 50–14–0 | 58–4–2 | +14.06 [3.91, 25.00] |
| **Primary total** | **134–57–1** | **155–33–4** | **+11.72 [4.95, 18.75]** |
| Center, stride 2 only, separate starts | 19–29–0 | 44–4–0 | +52.08 [35.42, 68.75] |

The [additional Factory comparison](confirm.json) used eight new starts per condition for the same four regular two-tick conditions. The five rivals shared each start. No pair repeated the full record of duration and both final health values on even a single matched game in this panel. These pilots still share code. The combined score gain was 14.69 percentage points [9.38, 20.00] on 32 distinct starts.

| Additional Factory pilot | Aurora | Bastion |
| --- | ---: | ---: |
| Original health-heavy Quay | 49–15 | 64–0 |
| [Scaled Formation selection](scaled.json) | 43–21 | 59–5 |
| Citadel | 53–11 | 57–7 |
| Formation | 51–13 | 53–11 |
| Pincer Early | 40–24 | 50–14 |
| **Total** | **236–84** | **283–37** |

The scaled selection is a frozen copy of the supplied `runs/s7/formation-scale-choice-best.json`. Quay and the scaled build appeared on development starts. The comparisons above use fresh starts. None of the results establishes live-game equivalence.

## Why it helped

The original question was whether to eliminate the Factory before its first waves grew. The primary data point more strongly to **minion defense**. Wins by tick 125 fell from 40 to 32. At tick 80 or termination, average enemy health removed fell from 35.4% to 30.7% while own health lost fell from 16.7% to 12.2%. A separate [component check](ablate.json) used 72 games per setting against Quay.

| Variant | Wins | Interpretation |
| --- | ---: | --- |
| Bastion | 56 | Reference |
| Inherited barrel group selection | 45 | All eleven lost wins were in the stride-only panel |
| Ignore minion targets | 38 | Larger loss across all three tested conditions |
| Remove movement adjustment | 56 | No win-count change |
| Remove longer search | 55 | Little evidence for search alone |
| Start at tick 80 | 54 | Small difference |
| Stop at tick 80 | 49 | An opening attack alone did less well |

Bastion wraps Aurora and preserves its legal 0/7/7/7/7/3/2/0 Spread Shot build. Both pilots consume the same rounded camera frames. The external evaluator receives adjudication data. The controller receives no labels, seed, simulator state or transport configuration.

* A radius-31 red square and a radius-17 red circle identify a likely Factory. Seeing a round rival permanently rules out the response. The controller estimates body and minion velocities, tracks a recently lost square for up to 60 ticks and limits extrapolation beyond direct sight.
* A center shot or a symmetric pair near the player's muzzle identifies a visible release group. Votes recover its phase independently of the interval between delivered frames. The next command can be held over a following tick. The planner targets whichever group releases inside that window. This corrects a failure in the inherited timing estimate when observations arrive every other tick without added delay.
* The cursor scorer projects the player's displacement and estimates time of flight under drag. It considers the body and each visible minion for either wing. Each barrel receives credit for its strongest expected overlap. Nearby minions can outweigh the body. A light pursuit adjustment follows lateral movement. The selected rule was chosen by simulator performance, with no new neural-network fitting.

## Guard checks

The [production-dispatch test](negative.json) applied Aurora and Bastion to identical observations while only Aurora controlled the simulated game. Deep equality covered every command field. In 144 games against Aurora, Northstar, Sail, Maple, Necromancer, Penta Shot, Auto Trapper, Annihilator and Rocketeer, **zero of 23,938 commands changed**. Full-rate Factory controls also matched on all 1,831 commands. In the positive controls, 1,673 of 3,458 commands changed across 24 of the 32 games.

The [transport stress panel](confirm.json) tied at 91–29 for each player, a score difference of 0.00 points [−2.50, 2.50]. All 72 full-rate, open full-rate and input-only queue comparisons had identical outcomes, durations and final health. Irregular arrival can initially look like a stable two-tick interval. The override stops permanently on an inconsistent gap. Ten of 48 jitter or burst comparisons differed on at least one recorded outcome, duration or final health value. The gate does not guarantee unchanged play on arbitrary irregular streams.

## Reproduction

Run from `rikhil/` with the pinned primary simulator. The eight recorded stages contain 3,948 games and 801,783 ticks, excluding repeat checks. The controller hook is `createBastion(weights,side,pilot)` before Aurora's other wrappers. The paired adapter directly wraps the frozen Aurora. The negative controls exercise the shared production loader.

```sh
node --test test/bastion.test.js
node season7/bastion/replay.js
```

To regenerate the study, run these stages sequentially. Each uses at most three local simulation workers. The initial panels compare command timing, direct pursuit, early attack and minion weighting. The range screen tests control after losing sight. Selection uses the development ranking specified in the study plan. Outputs other than worker count and wall time should reproduce.

```sh
node season7/bastion/base.js > season7/bastion/base.json
node season7/bastion/probe.js > season7/bastion/probe.json
node season7/bastion/check.js > season7/bastion/check.json
node season7/bastion/range.js > season7/bastion/range.json
node season7/bastion/select.js > season7/bastion/select.json
node season7/bastion/confirm.js model > season7/bastion/local.json
node season7/bastion/confirm.js > season7/bastion/confirm.json
node season7/bastion/ablate.js > season7/bastion/ablate.json
node season7/bastion/negative.js > season7/bastion/negative.json
```

The ordered records use [result, ticks, Aurora-side HP, Factory HP, enemy fraction lost by tick 80, own fraction lost by tick 80, ticks with visible square]. Conditions, then opponents, then ascending starts and seats 0 and 1 define the schedule. The command audit uses [ticks, commands, changed commands, first changed frame] with −1 when all commands match. All development and confirmation blocks are disjoint within [1300000000,1310000000).
