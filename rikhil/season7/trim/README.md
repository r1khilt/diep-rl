# Trim

Trim is a learned movement and aim controller for Spread Shot builds that trade projectile speed for durability. The original Windrose and Haven 2 use speed 7. A slower build can often outlast its opponent, but many of those games run out of time. The experiment tests whether the bot can finish more of them.

## Paired games

These scores weight a draw as half a win. The first two panels hold the build fixed and use Windrose as the underlying pilot. Each row lists wins, losses and draws in that order.

| Setting | Games each | Pilot | Recurrent Double Q | Score change with paired 95% interval |
|---|---:|---|---|---|
| [Speed 3, development](http://127.0.0.1:8765/studies.html?study=trimdev) | 256 | 169 / 6 / 81 · 81.84% | 231 / 20 / 5 · 91.21% | +9.38 pp [5.86, 12.89] |
| [Speed 5, transfer](http://127.0.0.1:8765/studies.html?study=trimtransfer) | 960 | 819 / 59 / 82 · 89.58% | 875 / 76 / 9 · 91.61% | +2.03 pp [0.83, 3.18] |

The speed-5 comparison uses 16 new opponents across eight classes and six delivery or environment settings. Training never used speed 5. The policy wins 56 more games and loses 17 more. Use the original pilot if avoiding a loss matters more than resolving draws. The learned policy beat Monte Carlo by 2.08 points [0.52, 3.65] and the same Double Q model without its margin by 2.34 points [0.73, 3.96]. Its gain over the best fixed tactic, Inside, was 0.63 points [−0.99, 2.24].

The [build comparison](http://127.0.0.1:8765/studies.html?study=crossover) includes the original speed-7 controllers and ten changed opponents. In 480 games per arm, Hybrid5 (speed-5 Haven 2 with Trim) won 457 and lost 23, scoring 95.21%. Original Haven 2 won 450, lost 24 and drew 6 for 94.38%. The interval on the +0.83 point change spans −1.25 to +3.02. The lower-speed result alone is insufficient reason to switch the playable bot. All intervals resample paired starts inside each fixed opponent and setting. These are simulator comparisons.

## Training

The [collection](trim-both.json) records a manifest for 3,063 simulated games, 1,665,789 ticks and 14,283 decisions. Training stratifies each opponent and setting across speeds 0, 3, 4 and 6. Each of 768 openings includes both the exact pilot outcome and up to three exploratory continuations. Three openings never reached the first decision. In 397 groups at least one outcome changed.

The action space includes eleven options, including doing nothing. The controller observes its equipped stat and delivered camera history. It can change course after 72 ticks, then every 96 ticks when the target is visible or recently seen and the bot is healthy. The bot backs off after a hit and stops intervening after a recognizable Spread Shot fan. The eleven outputs select movement and aim rules that account for remaining travel time and nearby objects.

Both estimators use two independent seeds, entity attention, a residual connection and a recurrent GRU. The [Gust trainer](../gust/README.md) gives both the same three warmup epochs and then compares Monte Carlo returns to Double Q estimates with traces. The default margin of 0.045 retains the pilot when two actions have similar estimates. Across 264 saved frames, the maximum numerical discrepancy between PyTorch and JavaScript was below 0.00000012.

## Reproduce

Run from `rikhil/`. To inspect the published model, measurements and replays use

```sh
node season7/trim/study.js verify trim
node season7/trim/study.js report trim dev transfer
node --test --test-concurrency=1 test/trim.test.js
```

For a full retrain, use a clean results directory, NumPy and PyTorch per [Gust](../gust/README.md).

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/trim/data.js run trim
python3 -B season7/gust/fit.py trim --count 2
node season7/trim/study.js export trim both 2
node season7/trim/study.js run trim dev transfer
node season7/ballast/cross.js run crossover
```

For direct deployment import `make` from [cross.js](../ballast/cross.js), call `make('trim',5,pilot)` on Windrose or Haven 2, and pass the returned weights to the usual `createAgent`. The game must use the build on those returned weights.
