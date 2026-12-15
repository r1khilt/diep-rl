# Flock

Flock plays level-45 Overlord. It reads the arena side, its own legal build, and rounded camera observations. The controller pairs drones across frames by predicted position and visible radius. It steers the group against the sideways drift of the leading drones, with less correction for drones already moving away.

Movement compares eight directions. Against enemy drones it estimates how a pursuer will turn in response to the tank's own future velocity. Shooters can trigger either a flank, a two-wave gathering maneuver, or a direct attack. The optional `weave` planner scores 40 routes with a turn through a visible volley. An observed rush activates the existing escape planner. These switches retain the same stats for the entire duel.

## Training

Run from `rikhil` with the normal simulation dependencies installed. The bundled `teachers.json` stores shared neural weights once and references the Pioneer, Snow and Talon weights under `models/`. This training roster includes earlier configurations which differ from some current published policies.

```sh
export S4_MAX_WORKERS=4
node season7/flock/train.js flock-test 200400000 mirror 16 15 10 16 3600
node season7/flock/prepare.js runs/s7/flock-test.json flock-root
```

The first stage mutates movement, interception and legal stats against drone opponents and self-play. The second command preserves that controller and seeds separate responses to other classes. An initial checkpoint freezes each candidate's build during further training.

Trainer arguments are the output stem, seed, focus, generations, population, screening games, finalist games, and time budget in seconds. The optional last arguments are an initial model or checkpoint (`-` for none) and the teacher file. Focus choices are `mirror`, `wall`, `rush`, `heavy`, and `mixed`. The time budget is checked between generations. `FLOCK_GENERATIONS` can cap a replay at an earlier checkpoint without changing the mutation schedule.

The trainer saves progress under `runs/s7/` after every generation. Each candidate faces the same screen. A fresh paired panel reranks the top fifth and the previous winner. Training scores include health and damage shaping. Use `evaluate.js` for separate game outcomes.

## Local checkpoint

The mirror search completed 16 generations and 3,376 games. The shooter pass completed 15 of its 22 planned generations in 3,590 games. Reproduce that stopping point after the two commands above, then run the separate evaluation.

```sh
FLOCK_GENERATIONS=15 node season7/flock/train.js flock-local-wall 202000000 wall 22 17 10 16 3600 runs/s7/flock-root.json
node season7/flock/evaluate.js runs/s7/flock-local-wall.json flock-panel 260000000 16 standard,lag,arena 1500
```

To skip fitting, use `season7/flock/local.json` as the first evaluation argument. It contains the leading candidate after the shooter pass. All 33 points remain fixed during play. Its shooter response uses an immediate flank. The two-wave attack and the optional weave planner were evaluated in development and were absent from this checkpoint's chosen tactics.

### Checkpoint results

The local simulator played 1,152 games at 1,500 ticks maximum. Each of the 12 opponents faced the same 16 fresh seeds in both seats under standard, delayed and off-center conditions. The panel includes seven opponents used by the two searches. Games sharing a start are correlated. A draw counts as half a point.

| Opponents | Wins | Losses | Draws | Points |
| --- | ---: | ---: | ---: | ---: |
| Pcurl19o, Wcliff19o, talon, snow | 268 | 77 | 39 | 74.9% |
| Ram, Spike | 164 | 28 | 0 | 85.4% |
| Bow, Prism | 92 | 100 | 0 | 47.9% |
| Striker | 0 | 94 | 2 | 1.0% |
| Orbit, moon | 79 | 67 | 46 | 53.1% |
| Bastion | 83 | 13 | 0 | 86.5% |
| All | 686 | 379 | 87 | 63.3% |

Flock is a useful opponent for training other Overlords. Striker's drone interception remained a decisive counter. The roster uses the default Striker settings and a 2/7/7/7/7/1/2/0 Spread Shot build.
