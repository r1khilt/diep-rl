# Undertow

Undertow tests an adaptive movement counter to the frozen Tidal in
the offline camera duel. It uses Spread Shot and reuses the existing
Summit or Helm aiming rule. No class identifier, mode, seed, seat,
opponent statistics or private game state enter the controller.

## Where Tidal lost

The original [clash panel](clash.json) had 20 opponents, five profiles
and 20 starts in both seats per opponent and profile. Tidal finished
3,263–309–428. Eight Spread Shot opponents accounted for 246 of those
309 losses. The table below gives the challenger's wins, losses and
draws. Full-rate totals include standard, arena, open and perturbed
physics. Irregular camera delivery is excluded.

| Challenger | Standard | Open | Full-rate total | Score |
| --- | ---: | ---: | ---: | ---: |
| Helm | 13–13–14 | 14–14–12 | 43–43–74 | 50.00% |
| Cover | 11–10–19 | 11–8–21 | 34–49–77 | 45.31% |
| Duelist | 11–15–14 | 7–17–16 | 39–60–61 | 43.44% |
| Kestrel | 6–10–24 | 7–11–22 | 20–51–89 | 40.31% |
| Sparrow | 3–22–15 | 7–21–12 | 18–98–44 | 25.00% |

Helm was symmetric in all 80 full-rate seat pairs. The two outcomes,
game durations and final health values matched under reversal. Those
43 wins reveal the effect of the start and seat. They provide no
evidence of a policy advantage. Cover was the sole challenger ahead
on both standard and open in the original panel, but lost that edge
on a small fresh check. It went 3–6–7 against Tidal across 16 games,
compared with 4–4–8 for Helm and 5–3–8 for Duelist.

## Mechanism

[The controller](index.js) watches the visible rival's velocity along
and across the line joining the two players. It smooths those components
over recent frames. When both players are moving laterally in the same
direction and the rival closes, the controller can reverse its orbit
early and briefly push inward. A minimum interval between turns prevents
rapid oscillation. The nearest wall can direct a reversal toward the
center. A rival near a boundary increases inward pressure. Low own
health can increase desired spacing to create time for recovery.

Movement scores include the existing 18-tick partial-contact forecast.
A candidate with slower shots corrects the speed estimate to match its
own expected six-tick travel distance. Reduced damage and penetration
also reduce the estimated outgoing strength. These are approximations.
The trajectory calculation reuses nominal drag and opponent stats.
The intervening controller only operates with a recognized visible
fan on full-rate observations. A profile with a delayed camera falls
back to the existing pilot. An ablation freezes the orbit on its usual
period and omits the added response to pursuit, reversals and corners.
It keeps the same build, health-dependent spacing and aim.

## Selection

Three preliminary screens compared build and movement ideas on new
standard starts in both seats. They provide development evidence only.
The first traded projectile speed, durability, movement and power.
The second explored regeneration while preserving most shot power.
Vine went 4–0–4, then 1–4–15 in 20 further games. In that follow-up,
Stone went 5–2–13 and its nonreactive version 5–6–9. The final screen
tested tighter turns, moving earlier toward an approaching rival and
extra movement speed. The three same-build finalists were
[Stone](stone.json), [Shift](shift.json) and [Flow](flow.json).
Each retains Tidal's allocation of 33 stat points.

## Paired standard check

The [first comparison](confirmation.json) used 16 disjoint starts in
both seats. Each ablation kept its candidate's parameters and disabled
the reactive turn, corner pressure and pursuit terms.

| Candidate | Adaptive pursuit | Without pursuit response |
| --- | ---: | ---: |
| Stone | 8–13–11 | 9–13–10 |
| Shift | 11–11–10 | 8–13–11 |
| Flow | 12–11–9 | 18–3–11 |

Helm scored 13–13–6 in the same comparison. FlowStill, the
[Flow ablation](flow-still.json), stood out at 73.44%. It retains the
existing collision forecast, health-based recovery and pressure-based
spacing. A further control called Flat also removes the last two terms.
The apparent leader was selected from several variants and needed new
starts before any claim of an advantage.

## Replication

**Flow finished 47–40–57 in the two further standard comparisons.**
This is 52.43% with a paired 95% interval of 46.53% to 58.68%.
It won more often than it lost. The data still allow a disadvantage.
The striking initial result for FlowStill failed to replicate.

| Comparison against Tidal | Flow | FlowStill | Flat |
| --- | ---: | ---: | ---: |
| Standard, 24 new starts | 14–10–24 | 11–17–20 | 12–21–15 |
| Standard, 48 further starts | 33–30–33 | | |
| Arena, open and physics, 24 new starts | 16–13–19 | 13–10–25 | 18–13–17 |

The last standard run tested only Flow. On the shared 24 standard
starts, Flow gained 10.42 percentage points over FlowStill [−2.08,
22.92], with seven fewer losses. In the three other profiles the two
scored identically in aggregate. Flow recorded three more losses there.
This makes Flow a useful adversary for testing. The evidence does not
establish a consistent counter to Tidal. The [compact outcomes](outcomes.json)
retain the original seats. Intervals use 4,000 bootstrap draws of
starting seeds within profile, with half a point awarded for a draw.

## Reproduction

All commands run from `rikhil/`. The original analysis reads the
existing Tidal clash checkpoint. The subsequent commands use disjoint
starting blocks, except that the transfer candidates intentionally
share their schedule. The original clash starts remain separate from
these development and test starts.

```sh
node season7/undertow/clash.js
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-control 975000000 4 Helm,Cover,Duelist standard,open
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-kits 975010000 3 Helm,Cover,Wake,Passive,Crash,Bait,Rock,Reef,Hull,Glide,Slip,Punch,Skin,Rush,Brittle,Heal,Spark,Shell standard
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-heals 975020000 4 Helm,Stone,Drop,Pool,Mist,Flood,Sea,Vine,Rain,Dew,Damp,Curl,Gush,Steam standard
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-screen 975030000 10 Helm,Cover,Vine,Stone,VineStill,StoneStill standard
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-tactics 975040000 5 Helm,Stone,Charge,Shift,Drive,Pull,Flow,ChargePlus,ShiftPlus,DrivePlus,PullPlus,FlowPlus standard
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-confirm 975050000 16 Helm,Stone,Flow,Shift,StoneStill,FlowStill,ShiftStill standard
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-replicate 975060000 24 FlowStill,Flat,Flow standard
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-transfer 975070000 8 FlowStill,Flat arena,open,physics
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-transfer-flow 975070000 8 Flow arena,open,physics
S4_MAX_WORKERS=2 node season7/undertow/evaluate.js undertow-fresh 975080000 48 Flow standard
node season7/undertow/report.js undertow-confirm FlowStill Flow
node season7/undertow/collect.js
S4_MAX_WORKERS=2 node --test test/undertow.test.js
```

## Larger searches

The [training runner](train.js) uses common starts for every proposal
and fresh starts for the shortlist. It ranks by terminal wins minus
1.12 times losses, with a 1.7 multiplier in the safe recipe. No damage
or remaining health enters fitness. Agility, point allocation, spacing,
pressure reactions and orbit reversals can vary. Each proposal keeps
full reload and a legal 33-point Spread Shot build. The movement recipe
fixes all stats. The speed recipe retains maximum damage and penetration.
Mixed and safe allow changing both. Safe adds Cover and Duelist to the
training opponents. The other three train directly against Tidal.

```sh
node season7/undertow/config.js undertow-smoke 975100000 smoke mixed
S4_MAX_WORKERS=2 node season7/undertow/train.js undertow-smoke
node season7/undertow/config.js undertow-mixed 976000000 full mixed
node season7/undertow/config.js undertow-speed 977000000 full speed
node season7/undertow/config.js undertow-move 978000000 full move
node season7/undertow/config.js undertow-safe 979000000 full safe
```

Each recipe embeds the frozen opponents and candidate seeds. Package
the selected input with entry `undertow/train`. On a dedicated host,
for example, use `S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/undertow/train.js undertow-mixed`.
The maximum per full run is 70,720 training games and 1,680 evaluation
games. Collection checks a 2,900-second soft time budget at the end of
each generation. The final comparison evaluates Helm, Cover, a matched
movement ablation and the search winner. Actual job and tick counts
are recorded in `usage`. The 60-game local smoke run used short games
to check wiring and carries no selection weight.
