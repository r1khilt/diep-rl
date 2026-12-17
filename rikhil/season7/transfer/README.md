# Transfer experiments

This optional controller wraps an existing full-reload Spread Shot pilot. The base pilot continues to receive the public camera on every new frame. The wrapper gets the same observations, its equipped build and the public arena side. It does not receive the opponent's class, simulator identity, seed or hidden positions.

- When at least two small red triangles are visible, aim at the source of the swarm. Match a barrel from the staggered Spread Shot volley to a predicted body position and favor a wing covering the swarm. If the body has never appeared, approach the observed concentration.
- For a large round hazard omitted by the ordinary movement planner, require two matching observations and closing motion. Project it against eight possible tank paths with drag and input delay. Change movement only when a path is threatened. Retain the original aim.
- The optional `after` parameter enables recovery after a prolonged absence of the opponent. Infer likely firing positions from inbound trajectories near the camera edge. If there is no recent trail, search the arena in a loop. Return control on sight of a body.

## Policies

`local.json` contains the transfer settings alone. Attach them as a top-level `transfer` property. Foil uses Dance as the base. Relay uses Rook, the V-trace Cross policy carrying the local Crush override. Quest adds `after: 420` to Relay. Scout adds the same recovery behavior to Foil. These names identify the evaluation configurations below.

## Reproduction

Run from `rikhil`. The sibling evaluation requires the existing adjacent `danny/booster/sim` checkout. It uses the usual unmodified scripted opponents, two-tick input delay, two-tick samples, default spawn behavior and a 2,250-tick cap. Each class includes ordinary and fast builds when supported. Class means give each opponent class the same weight regardless of how many builds are available.

```sh
export S4_MAX_WORKERS=2
node --test test/transfer.test.js
node season7/transfer/recipes.js transfer7-swarm-in screen 950200000 10
node season7/away-run.js transfer7-swarm runs/s7/transfer7-swarm-in.json
node season7/transfer/recipes.js transfer7-round-in round 950500000 12
node season7/away-run.js transfer7-round runs/s7/transfer7-round-in.json
node season7/transfer/recipes.js transfer7-target-in target 951000000 40
node season7/away-run.js transfer7-target runs/s7/transfer7-target-in.json
node season7/transfer/compare.js runs/s7/transfer7-target.json
node season7/transfer/recipes.js transfer7-wide-in full 952000000 5
node season7/away-run.js transfer7-wide runs/s7/transfer7-wide-in.json
node season7/transfer/compare.js
node season7/transfer/recipes.js transfer7-recover-in recover 952000000 5
node season7/away-run.js transfer7-recover runs/s7/transfer7-recover-in.json
node season7/transfer/compare.js runs/s7/transfer7-wide.json runs/s7/transfer7-recover.json
node season7/transfer/recipes.js transfer7-confirm-in confirm 953000000 10
node season7/away-run.js transfer7-confirm runs/s7/transfer7-confirm-in.json
node season7/transfer/compare.js runs/s7/transfer7-confirm.json
node season7/transfer/home.js transfer7-home 956000000 8 standard,arrival hard
node season7/transfer/home.js transfer7-control 956500000 3 standard,arrival quest
node season7/transfer/compare.js runs/s7/transfer7-control.json
```

## Results

The earlier Dance run in `climb-away` had 20 losses in 1,298 scripted games. Ten came against Battleship and six against Rocketeer. Two small development screens compared eight swarm responses and seven dodge configurations. The default settings tied for the most wins on both screens and were retained.

The targeted check used 80 fresh starts per class. Each entry shows wins, losses and draws.

| Player | Battleship | Rocketeer | Total |
| --- | --- | --- | --- |
| Dance | 53 / 25 / 2 | 66 / 13 / 1 | 119 / 38 / 3 |
| Foil | 80 / 0 / 0 | 78 / 0 / 2 | 158 / 0 / 2 |
| Rook | 52 / 25 / 3 | 64 / 14 / 2 | 116 / 39 / 5 |
| Relay | 80 / 0 / 0 | 79 / 0 / 1 | 159 / 0 / 1 |

On this panel, two of Dance's wins and one of Rook's wins became draws. On a separate 32-class check, both modified policies won 288 games, lost one and drew six in 295 starts. The 550 paired comparisons outside the two target classes matched both duration and result. The matching outcomes do not establish identical behavior for every possible game.

The home simulator used two builds of each target class, eight seeds and both seats for each of two layouts. Dance won 90 of 128 and Rook won 88 of 128. Foil and Relay each won all 128.

### Recovery after 420 ticks

In five of six timed-out development starts the camera never saw the rival body. After 420 ticks without a sighting (about 16.8 seconds), Scout and Quest follow recent inbound fire or patrol the arena. Replaying the same 295 starts, each resolved all six draws into wins and finished 294 / 1 / 0 with a 99.69% class mean. These starts informed the design.

A fresh 32-class check used 10 starts for each of 59 class and build combinations, in the sibling simulator's default seat. Class means below are equal-weighted across classes.

| Player | Wins | Losses | Draws | Class mean wins | Total ticks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rook | 580 | 3 | 7 | 98.28% | 152,444 |
| Relay | 583 | 0 | 7 | 98.75% | 150,174 |
| Quest | 588 | 0 | 2 | 99.53% | 130,448 |

Quest converted seven Relay draws to wins and two wins to draws. Overall duration fell by 13.1%. A small primary simulator control used Talon, Orbit, Prism, Lake, Citadel and Hybrid across both seats and two conditions, three seeds per condition. Rook and Relay matched in result and duration for all 72 games (58 / 7 / 7). Quest finished 58 / 8 / 6. Two games changed duration against Orbit under arrival, including one draw becoming a loss (956510001, seat zero). Keep recovery optional. The scripted sweep alone cannot establish an advantage against learned opponents.

## Timing experiments

The [stress panel](stress.md) isolates input delay, camera delay, jitter and lost observations in the primary simulator. [Sync](latency/README.md) is an optional response to the largest observed failures. It uses friendly pellet timing to adjust aim. It requires an explicit `transfer.latency` setting.
