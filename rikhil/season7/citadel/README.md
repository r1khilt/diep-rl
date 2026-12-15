# Citadel

Citadel plays level-45 Factory in the offline duel simulator. It controls the tank through Flock's movement planner, then directs all minions with one shared cursor. It receives its own rounded camera frame, the public map side and its own legal build. Only visibly friendly circles of the minion radius join the formation. A red object appearing at spawn stays a hazard.

Minions can approach, orbit or retreat depending on the distance to the cursor. Each tracked minion suggests an intercept point and two steering points. An estimate of turret timing raises the priority of accuracy when a minion is about to fire. The controller scores all proposals across the visible formation. Each tick it sends one shared aim and one movement direction.

The optional escort profile activates after seeing an enemy drone. It can reverse the cursor to keep minions near a defensive position in front of the body. On estimated volley ticks it aims at the opposing tank. This timing assumes the normal full-reload cycle, so delayed controls and disrupted minion spawns can reduce its accuracy.

## Local experiment

Run from `rikhil` after the usual project setup.

```sh
export S4_MAX_WORKERS=3
node --test test/citadel.test.js
node season7/citadel/bench.js season7/citadel/local.json citadel-confirm 284000000 16 standard,lag,arena 1500
```

The small local search tested different movement, health and damage allocations and three priorities for turret accuracy and steering. A separate 12-generation mixed search played 1,836 training games. In a five-candidate selection round the simpler manually specified controller edged out the final mixed search winner. The file `local.json` stores that simpler controller, with movement 1, reload 7, minion damage 7, minion health 7, minion speed 7, body damage 2, max health 2 and regeneration 0.

The confirmation used 16 fresh seeds, both seats, and standard, delayed and off-center conditions. A timeout after 1,500 ticks gives each player half a point. Games with a common starting seed are correlated.

| Opponent | Wins | Losses | Draws |
| --- | ---: | ---: | ---: |
| Sieve | 95 | 1 | 0 |
| Lake | 95 | 1 | 0 |
| Prism | 95 | 1 | 0 |
| Orbit | 81 | 15 | 0 |
| Bolt | 22 | 71 | 3 |
| Breach | 28 | 66 | 2 |
| Flock | 35 | 61 | 0 |
| Talon | 34 | 61 | 1 |
| Snow | 44 | 52 | 0 |
| Ram | 48 | 48 | 0 |
| Total | 577 | 377 | 6 |

The profile punished three strong Spread Shot opponents. Bolt and Breach exposed its main weakness by rushing the Factory body. Both opponents use the respective Sieve and Lake stats and enable Striker's Factory response.

## Escort experiment

A separate comparison used the same 12 starting seeds in both seats. The three drone pilots were Talon, Flock and Snow. Entries are wins, losses and draws.

| Control | Standard | Delayed | Off-center |
| --- | --- | --- | --- |
| Original | 18 / 54 / 0 | 22 / 50 / 0 | 44 / 27 / 1 |
| Escort | 32 / 32 / 8 | 0 / 72 / 0 | 43 / 27 / 2 |

The delayed loss prompted a change. `adaptive.json` uses the escort until a missed camera tick, then returns to ordinary movement and aim. It went 30 / 42 / 0 on the same delayed drone starts. That is a development result. Both versions retain ordinary controls against Sieve and Lake.

```sh
node season7/citadel/bench.js season7/citadel/local.json citadel-escort-control 285000000 12 standard,lag,arena 1500 Talon,Flock,Snow,Sieve,Lake
node season7/citadel/bench.js season7/citadel/escort.json citadel-escort-check 285000000 12 standard,lag,arena 1500 Talon,Flock,Snow,Sieve,Lake
node season7/citadel/bench.js season7/citadel/adaptive.json citadel-adaptive-check 285000000 12 lag 1500 Talon,Flock,Snow,Sieve,Lake
node season7/citadel/bench.js season7/citadel/adaptive.json citadel-adaptive 291000000 12 standard,lag,arena 1500
```

### Adaptive confirmation

The final command above ran a separate confirmation on 12 new starts, both seats and all three conditions. Adaptive scored 453 wins, 243 losses and 24 draws in 720 games, or 64.6% with half credit for draws. The original and adaptive confirmation sets have different seeds. The tables describe performance on each panel separately.

| Opponent | Wins | Losses | Draws |
| --- | ---: | ---: | ---: |
| Sieve | 70 | 2 | 0 |
| Lake | 70 | 2 | 0 |
| Prism | 71 | 1 | 0 |
| Orbit | 66 | 5 | 1 |
| Bolt | 23 | 49 | 0 |
| Breach | 21 | 50 | 1 |
| Flock | 43 | 29 | 0 |
| Talon | 29 | 35 | 8 |
| Snow | 31 | 28 | 13 |
| Ram | 29 | 42 | 1 |

The adaptive formation won a majority against Flock. It remained vulnerable to fast approaches by Bolt, Breach and Ram. Against the three Overlords it won 40 of 72 standard games and 27 of 72 delayed games, so accurate timing is still important.

## Training

```sh
S4_MAX_WORKERS=3 node season7/citadel/train.js citadel-fit 282000000 mixed 12 14 8 12 90
S4_MAX_WORKERS=3 node season7/citadel/train.js citadel-escort-smoke 290000000 escort 1 5 3 4 60 season7/citadel/local.json
```

The arguments are the output stem, random seed, focus, generations, population size, screening games, second-round games, and time budget in seconds. Optionally append a starting checkpoint or model, then a custom league JSON. Use `-` for the starting policy to let stats evolve. An input checkpoint fixes each candidate's build. A league can provide `players` as a name-to-policy map, `focus` as a list of opponent names, and `modes` as a list of conditions.

The available focuses are `shooters`, `swarm`, `escort`, `rush` and `mixed`. The escort mode initializes the swarm profile with the defensive formation. The fallback is optional and can be enabled by seeding with `adaptive.json`. Search candidates share opponents and starting positions within each generation. Finalists including the incumbent face fresh paired starts. The search score includes health and a timeout penalty. The benchmark reports actual outcomes.

Checkpoints under `runs/s7/` include the leading candidates under `elite`, periodic snapshots, history and usage. The trainer checks the time budget between generations. `CITADEL_GENERATIONS` can cap the run at a particular checkpoint while retaining the original mutation schedule.
