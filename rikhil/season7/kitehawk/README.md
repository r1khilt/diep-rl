# Kitehawk

Kitehawk is a Factory challenger to released Spread Shot controllers. The deployable checkpoint is [local.json](local.json). Call `createKitehawk(weights, side)` from [index.js](index.js) for a checkpoint carrying `weights.kitehawk`. It takes the public arena side, its own build and the delivered rounded camera. The simulator adjudicates true health separately. There is no opponent label, seat, seed, transport flag or simulator state in the pilot.

## Frozen results

**Kitehawk scored 46.88% against four strong Spread Shot policies.** It improved on Osprey Gate by 7.81 percentage points (paired 95% interval +4.00 to +11.81). The score interval was 43.31% to 50.38%. The result did not establish break-even across all modes. Standard and open were winning records, while lag remained a weakness.

The [11-way selection](finalists.json) chose Fixed23-3, which scored 188/400 against 185.5 for a fixed handoff and 176 for the first learned handoff. The winner uses neither learned handoff. It has the same stats as Gate and starts Wind steering on tick eight when active. It favors persistent lateral movement and wider flanks with a tighter aim tolerance. Its shared Quay cursor uses approximately 292 units of flank width and 152 of depth.

The [primary comparison](primary.json) used 20 new starts per opponent and mode, both seats and up to 1,500 ticks. The row groups below describe the same 800 games per controller. Counts are wins, draws and losses.

| Group | Kitehawk | Gate | Kitehawk score |
| --- | --- | --- | ---: |
| Overall | 374 / 2 / 424 | 312 / 1 / 487 | 46.88% |
| Equinox | 103 / 1 / 96 | 84 / 0 / 116 | 51.75% |
| Solstice | 91 / 0 / 109 | 84 / 1 / 115 | 45.50% |
| Tidal | 95 / 1 / 104 | 68 / 0 / 132 | 47.75% |
| SextantGRU | 85 / 0 / 115 | 76 / 0 / 124 | 42.50% |
| Standard | 94 / 2 / 64 | 68 / 1 / 91 | 59.38% |
| Open | 94 / 0 / 66 | 78 / 0 / 82 | 58.75% |
| Arena | 65 / 0 / 95 | 57 / 0 / 103 | 40.63% |
| Lag | 54 / 0 / 106 | 55 / 0 / 105 | 33.75% |
| Physics | 67 / 0 / 93 | 54 / 0 / 106 | 41.88% |

Against Tidal and SextantGRU together, the difference was +9.13 points (95% interval +4.00 to +14.25). The first learned switch, called Ablation in the reports, scored 45.38% across all four opponents.

The [control panel](controls.json) used eight new starts per opponent and mode. Kitehawk scored 330 wins, three draws and 147 losses versus Gate's 315 wins, five draws and 160 losses. Of the 14 extra points, 13 came from Bolt, an older Spread Shot controller. Atlas, Maple and Orbit had matching outcome totals. Flank and Hunter each gained half a point. The mixed panel result of 69.06% reflects several favorable matchups.

The [timing replay](cost.json) used 2,190 Gate camera frames and nine timed passes after three warm-ups. Median elapsed times per frame were 61.42 microseconds for Kitehawk, 49.19 for Gate and 66.23 for the learned switch on this host. Throughput in other environments can differ.

The complete experiment counted 100,452 simulated games and 18,962,885 ticks. These include repeated starts with different controllers. They exclude test and timing replays.

## Experimental design

Every comparison uses the same starts for each candidate in both seats. Open, arena, standard, lag and physics are separate modes. Physics varies four scales by up to 5% each. The two development opponents are Equinox and Solstice. Tidal, SextantGRU and the unrelated control panel enter only after final selection. All use distinct starts within each stage. Several of these Spread Shot policies share components and may behave similarly against Factory, so new labels do not establish distinct styles. The final evidence measures simulator performance. No live game or sealed benchmark was used.

A point is a win plus half a draw. Confidence intervals use 4,000 bootstrap samples of complete paired starts within each opponent and mode. The paired difference reuses each sampled start across controllers. Development scores guided choices, including the selection of this family. They are separate from the final comparison.

## What was tried

* The opening sweep varied 12 legal builds and four movement schedules. Spending a speed point on health led with 94 wins in 192 matches. Reducing reload to five lost 180 of 192. A rush in the planner screen lost 64 of 64. An initial wide approach scored 32.5 of 64 and fell to 62 of 180 on reselection.
* Two evolutionary searches changed timing, lateral pressure, spacing, build and shared cursor control. The free search ran 20 generations of 22 candidates. The fixed search ran 28 generations of 32 candidates at Osprey's 5/7/7/7/7/0/0/0 allocation. Each used four rotating modes. Ranking assigns 92% weight to score and 8% to the worst mode, then adds 0.145 times mean final health-fraction margin. The controller keeps Early's behavior until it sees three small hostile rounds together. A replacement runs on the same frames before taking over.
* Movement options include a two-leg plan that evaluates straight and turning paths under drag, projects incoming rounds and discounts the threat behind friendly units. Formation actions cover the newest unit, then release it to a flank. The cursor solver considers minion firing phases and the three steering regions. Inverse cursor plus repel underperformed. Neither an aggressive vertical visibility constraint nor the best wall-aware spacing variant surpassed the starting pilot in the 120-game spacing screen.
* Reselection tested 33 candidates across 180 games each. T8 led with 86 wins, two draws and 92 losses. It began Wind steering at tick eight, changed flank width and reduced oscillation. On a new 320-game promotion round, T8 scored 138 points, movement alone 123.5 and cursor alone 119.5 versus Gate's 127. The same T8 controller on the slower build scored 126.
* At or after tick 28, a visible threat and friendly minion can trigger a handoff. Six branches were played from the same prefix on each of 1,920 assignments. The trainer checks the full decision vector for agreement across branches. Jointly partitioned randomized trees estimate each tactic's reward minus that start's average. Camera features include body and minion motion, projected approach lanes, health, wall clearance and delivered time. Only the selected new controller is warmed on prior observations. The predictor sees no simulated outcomes at play time.
* Whole starts stay together across five folds. Depth two led at 876 points versus 852 for the best fixed switch. On fresh promotion, both scored 145 of 320. A second decision at tick 72 matched or changed an existing plan on 1,280 new assignments. Its best fold score was 542 versus 543 for retaining the first decision. Fold scores are for model selection.

## Reproducing the run

From `rikhil/` with the pinned simulator and a recent Node version supporting `import.meta.main`, run the stages in order. Each writes only its private outputs under `runs/s7/kitehawk-*`. One worker is the default. The two evolutionary searches can run independently. The published models and raw outcomes in this folder allow reconstruction without rerunning training.

```sh
for stage in open probe evolve locked pick branch promote spacing late finalists measure
do
  node --v8-pool-size=1 --single-threaded-gc season7/kitehawk/$stage.js || exit 1
done
node --test test/kitehawk.test.js
node season7/kitehawk/replay.js
node season7/kitehawk/cost.js
```

For a larger dedicated host, set `S4_MAX_WORKERS` to the CPU allocation before starting the stages. The worker pool preserves schedule order. Worker count and elapsed time will differ. The first six fixed generations feed the shortlist, the next twelve feed promotion and the last ten feed the finalists. The published replay checks counts, recomputes evolutionary rankings, refits both policies and reconstructs final intervals. The cost script times identical recorded camera histories, excluding setup and simulation.

## Transfer to newer pilots

Play the two frozen Factory builds from the [local arena](http://127.0.0.1:8090/) as Kitehawk and Osprey, or run `npm run duel -- 1716100000 Windrose standard 0 60 Kitehawk`. Swap 0 for 1 to take the opposite seat.

A [new comparison](transfer.json) varied delivery and layout over all 14 Windrose settings. Each controller played both seats of 24 starts per setting per rival. Kitehawk had 959 wins, 1,726 losses and three draws for **35.73%**. Osprey had 901 wins, 1,786 losses and one draw for **33.54%**. The gain was 2.19 percentage points [0.48, 3.91] over 1,344 paired starts. The differences from the five-mode test above reflect both the changed opponents and changed conditions.

| Rival | Kitehawk score | Difference in points | Paired 95% interval |
| --- | ---: | ---: | ---: |
| Windrose | 35.04% | +2.38 | −0.82 to +5.73 |
| Orrery | 31.99% | −0.45 | −3.72 to +2.98 |
| Orbitals | 39.06% | +1.71 | −1.86 to +5.21 |
| Polar | 36.83% | +5.13 | +1.93 to +8.41 |

Kitehawk won 105 of 192 center games, 103 of 192 open games and 142 of 192 clean large-map games. With observation loss it lost all 192. It won just five jitter games and one uneven-delivery game. Windrose remains the general-purpose player. Kitehawk supplies a harder opponent for Factory practice.

Run `node season7/kitehawk/transfer.js report transfer` to check the paired records, or `S4_MAX_WORKERS=1 node season7/kitehawk/transfer.js run transfer` to reproduce this panel in a clean run directory.

## Broader roster

The [48-class comparison](general.json) covered eight settings with six fresh starts per rival and setting. Each player contested both seats of 2,304 starts. Kitehawk won 3,932 games, lost 653 and drew 23 for 85.58%. Osprey won 3,848, lost 728 and drew 32 for 83.85%. The advantage was **1.73 points** [1.29, 2.17]. Several other experiments include more delivery settings. This panel supports comparing the two Factory pilots with each other.

Use the [paired comparison tool](http://127.0.0.1:8765/studies.html?study=factory) or run `node season7/kitehawk/transfer.js report general`. Substitute `run` for `report` in a clean output directory for fresh simulation.
