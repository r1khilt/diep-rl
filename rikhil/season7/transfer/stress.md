# Camera timing and lost observations

The primary simulator runs both camera policies with identical transport settings. Each match uses a fixed legal level-45 build per seat. Reuse the same physical starts and timing streams across all players and profiles, then swap seats. This measures **relative score when both players experience the same kind of impairment**. It cannot predict a live connection or isolate what happens when only one player lags.

## Reproduce

From `rikhil` with the existing simulator dependencies installed, run

```sh
export S4_MAX_WORKERS=2
node --test season7/transfer/stress.test.js test/transfer.test.js
node season7/transfer/stress-run.js transfer7-stress season7/transfer/stress-panel.json
node season7/transfer/stress-report.js runs/s7/transfer7-stress.json
```

The default panel runs Relay and Quest against Lake, Citadel, Rocketeer and Battleship on the center map and the shape-rich spread map. Two seeds, both seats, four rivals, two maps, eight profiles and two players give 512 games. To run the longer Quest panel on fresh starts, reuse the saved configurations.

```sh
node --input-type=module <<'JS'
import {read,save} from './season6/common.js'
const {spec}=read('runs/s7/transfer7-stress.json')
save('runs/s7/transfer7-extended-in.json',{...spec,seed:957200000,count:16,players:{Quest:spec.players.Quest}})
JS
node season7/transfer/stress-run.js transfer7-extended runs/s7/transfer7-extended-in.json
node season7/transfer/stress-report.js runs/s7/transfer7-extended.json
```

To evaluate other camera controllers, set `players` and `bench` to objects mapping names to full saved weights in the panel JSON. A result contains the expanded `spec`, counters by game, and paired point differences against the first profile and the first player. The reporter checks schedule completeness and transport accounting. The score is one point for a win and half for a draw, including timeouts. The reported standard error uses the sample variation of paired score changes across seeds, averaging both seats, maps and opponents within each seed. Very small panels serve as checks only.

## Timing contract

- Choose `standard`, `arena`, `wide`, `open` or `danny` for placement. Keep placement unchanged across profiles. The simulator runs at 25 ticks per second. Set `inputTicks`, `viewTicks` and `jitterTicks` to integers from 0 through 50. Jitter independently offsets each direction by an integer in the specified symmetric range while preserving delivery order.
- The primary simulator generates the rounded public observation and maps normalized aim to world coordinates when submitting a packet. The server constrains this target to its current viewport upon processing. In a bunch of inputs it uses the first mouse and movement and can retain a click from later packets. The native input queue still drains during silence. A null action submits no packet, leaving the previous world mouse and buttons unchanged unless pending inputs arrive.
- On the view side, only the newest due frame is available each tick. Discard startup nulls, repeated source IDs and coalesced intermediate frames. A fresh frame is eligible for at most one decision. `drop` is the desired fraction of source observations missed, from 0 to 1. The receiver masks the delivered frame after native coalescing. The controller never receives a miss indicator. The underlying camera stream continues uninterrupted, and a discarded frame cannot be retried.
- Loss masks use an independent stream for each physical seat and seed. Advancing even over skipped source ticks keeps the masks aligned as delay changes. With `burst: 1`, drops are independent. For length L, when outside a burst start dropping L source frames with probability p / (L − (L − 1)p), targeting the same long-run loss p. Adjacent bursts can merge. Empirical loss can vary with match length and coalescing.
- `stride` and `burst` range from 1 to 50. On an off-stride receiver tick, skip the fresh frame and send nothing. The established `arrival` mode instead resubmits a held normalized mouse offset every other tick using the new camera. This can move the world target during a missed observation. The stress panel deliberately excludes that mode and the direct-input PPO adapter.
- `used`, `dropped` and `skipped` partition fresh frames. Adding fresh, startup and repeated counts gives game ticks per seat. `coalesced` counts missing intermediate source frames separately. Age is measured on consumed observations only and excludes input delay. Silence counts consecutive ticks with no new command. The first channel in each result belongs to the evaluated player, even after seat reversal.

## Results for Quest

The pilot ran 512 games. Both players posted identical W/L/D in every profile on those two seeds. The larger check used 16 fresh seeds for Quest alone, for 256 games per profile and 2,048 games in total. Each timing condition below changes both players. The last four columns are Quest's points as a percentage against each rival.

| Profile | Wins / losses / draws | Points | Lake | Citadel | Rocketeer | Battleship |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Clean | 185 / 16 / 55 | 83.0% | 55.5 | 76.6 | 100.0 | 100.0 |
| Input 2 | 184 / 21 / 51 | 81.8% | 52.3 | 75.0 | 100.0 | 100.0 |
| View 2 | 184 / 21 / 51 | 81.8% | 52.3 | 75.0 | 100.0 | 100.0 |
| Fixed 2 each way | 165 / 89 / 2 | 64.8% | 98.4 | 4.7 | 57.8 | 98.4 |
| Fixed plus jitter ±2 | 182 / 74 / 0 | 71.1% | 100.0 | 17.2 | 67.2 | 100.0 |
| Fixed plus 20% independent loss | 173 / 83 / 0 | 67.6% | 100.0 | 7.8 | 64.1 | 98.4 |
| Fixed plus 20% loss in bursts of 4 | 164 / 92 / 0 | 64.1% | 100.0 | 6.3 | 51.6 | 98.4 |
| Jitter plus burst loss | 185 / 70 / 1 | 72.5% | 96.1 | 23.4 | 70.3 | 100.0 |

Input-only and view-only runs matched result, duration and final health across all 256 matched games. Four total ticks of fixed delay cost 18.2 percentage points relative to clean timing, with a paired standard error of 1.6 points. Citadel and Rocketeer explain the losses, offset in part by Lake's reversal. In isolation the loss effects are small relative to sampling error. Independent loss changed the fixed score by +2.7 ± 2.5 points, burst loss by −0.8 ± 2.1, and burst loss under jitter by +1.4 ± 3.0. These are one standard error in each direction.

The jitter-only receiver consumed fresh decisions on 50.4% of ticks. The combined case fell to 40.0% and had a maximum of 17 consecutive ticks without a command. That profile discarded 20.6% of fresh observations. Tick gaps due to native jitter are counted separately.
