# Crush

Crush wraps a full-reload Spread Shot pilot. The reference policy takes the complete Dance configuration, including its build, and adds a top-level `crush` object. `createCrush(weights, side, pilot)` returns a function that accepts the same rounded camera observation as the wrapped pilot.

## Detection and control

The default trigger requires a red square of radius 31 and a red circle of radius 17. The square alone also matches Necromancer. The local model additionally enables an off-screen search. A Factory can see vertically beyond a Spread Shot camera. An approaching round minion can reveal that flank if it persists at radius 17 and a radius-9 shot is also observed, with no round opponent body seen. This is a visual heuristic. Before confirmation the wrapper returns the base pilot's original action. It continues feeding each new frame to the original pilot so it can hand control back after losing track of a Factory.

The controller estimates the active pair of barrels from visible friendly shots. Both wings can put a round on the predicted body position. The second round travels at twice the wing angle from that direction. Crush chooses the wing which puts that extra round closest to an approaching minion. This lets it keep firing at the Factory while covering part of its flank. The optional guard can direct the primary stream to an immediate threat.

The movement planner scores eight directions, using observed Factory velocity and projected overlap with minions and shots. It can apply a separate parameter patch after a skipped camera tick. In the optional synchronization experiment, newly observed small rounds near a minion provide a timing signal for a lateral juke.

## Reproduction

Run from `rikhil`. The benchmark keeps a row per game in `runs/s7/`. It swaps seats on every start, uses identical starts for each policy and opponent, and advances the seed range by 10,000 between conditions.

```sh
export S4_MAX_WORKERS=2
node --test test/crush.test.js
node season7/crush/probe.js crush-grid
node season7/crush/bench.js runs/s7/crush-grid.json crush-grid-out 230100000 4 standard,lag,open Bastion,Citadel 700
```

The 48-game development screen per candidate favored pressing the body over retreating to intercept minions. Dance scored 34 wins, 13 losses and one draw. The default Crush profile scored 44 wins and four losses. Disabling the spare barrel selection gave 33 wins and 15 losses. This screen is small and was used to choose the candidates for further evaluation.

### Training and selection

```sh
node season7/crush/train.js crush-fit 230300000 mixed 10 14 10 16 3600
node season7/crush/probe.js crush-select runs/s7/crush-fit.json
node season7/crush/bench.js runs/s7/crush-select.json crush-selection 230500000 6 standard,arena,physics,open,lag Bastion,Citadel 1000
```

The training search used 1,992 games. Each candidate faces common starts. The top fifth and previous winner face a separate paired panel. The score includes remaining health, survival and a small timeout penalty. Final comparisons use actual outcomes. The local model uses the hand-specified synchronized juke and off-screen search. It was selected after a second development check because those changes performed better than the ten-generation search winner.

Trainer arguments are the output stem, seed, focus, generations, population, screening games, paired finalist games and seconds. Two optional arguments accept a prior checkpoint and a JSON containing extra `players`, opponent `names` and conditions under `modes`. Supply `-` to skip a starting checkpoint. Fitting modes are `mixed`, `stock`, `lag`, `space` and `sync`. The final mode also tunes turret timing. Each checkpoint includes the leading candidates, periodic winners, history and simulation usage. A time budget stops between generations. `CRUSH_GENERATIONS` can cap a replay without changing the mutation schedule.

### Confirmation

```sh
node season7/crush/bench.js season7/crush/local.json crush-confirm 242000000 20 standard,arena,physics,open,lag Bastion,Citadel 1500
node season7/crush/paired.js runs/s7/crush-confirm.json
```

Each pilot played 400 games on 100 fresh starts. Both opponents used both seats under each condition. The table shows wins, losses and draws. A draw scores half a point.

| Opponent | Dance | Crush |
| --- | --- | --- |
| Bastion | 124 / 75 / 1 | 172 / 28 / 0 |
| Citadel | 133 / 66 / 1 | 161 / 37 / 2 |
| Total | 257 / 141 / 2 | 333 / 65 / 2 |

Crush scored 83.5% compared with Dance's 64.5%. On matched games, 95 improved, 18 worsened and 287 stayed equal. Grouping the two seats and both opponents by starting seed gave 60 better starts, 8 worse and 32 tied. The standard condition alone gave 38 wins in 40 games against Bastion and 39 in 40 against Citadel. Larger arenas and delayed controls were more difficult. Each opponent cleared the 90% win target on standard starts. The pooled results across all five conditions fell short of that target.

### Optional delayed timing

```sh
node season7/crush/probe.js crush-lag-pair clock
node season7/crush/bench.js runs/s7/crush-lag-pair.json crush-lag-paired 236500000 32 lag Bastion,Citadel 1500
node season7/crush/paired.js runs/s7/crush-lag-paired.json Half
```

After a missed camera tick, `half.json` shifts the estimated barrel phase forward by half a tick. The separate 128-game delayed panel per pilot produced 102 wins, 25 losses and one draw for this variant, 100 wins, 27 losses and one draw for the local controller and 95 wins with 33 losses for Dance. The two additional wins over the local controller warrant a larger test before changing the default.

For an existing full-reload Spread Shot policy, copy only the `crush` field from `local.json` to keep the original stats and base controller. The tests check unchanged inputs on sample starts for all 47 other legal classes. This check covers the tested starts and frames. As with any visual classifier, a misleading combination of silhouettes could affect a previously unseen case.
