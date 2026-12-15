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

## Expanded training

The larger run collected 104,061 games, 52,989,081 simulation ticks and 447,134 decisions. Each of the 16 shards used one of four legal speeds. The 27,648 starting seats cover 72 opponents and eight settings. Of these, 25,471 reached the first decision and 9,104 had different outcomes between continuations. Every fit uses this same collection, which the ledger counts once.

| Encoder | Entity attention | GRU memory | Checkpoint |
| --- | --- | --- | --- |
| MLP | Off | Off | [Weights](trimlarge-mlp.json) |
| Attention | Two heads | Off | [Weights](trimlarge-attention.json) |
| GRU | Off | On | [Weights](trimlarge-gru.json) |
| Both | Two heads | On | [Weights](trimlarge-both.json) |

Each checkpoint contains Monte Carlo and Double Q fits from two random initializations each. The [training code](../gust/fit.py) uses nine epochs, with identical targets and batch order for the first three. The [encoder](../memory/model.py) uses a width of 32 and up to sixteen visible objects per observation. All four exports agreed with PyTorch to within 0.0000002 on 188 saved decisions per architecture.

### Transfer to Vortex

The [first test](http://127.0.0.1:8765/studies.html?study=trimlarger) replaces only the tactical action selector in Vortex. Its build uses speed five, absent from training. The camera gate, warm-up, fallback controller, late-game policy and other specialists remain fixed. Eight new opponents played two starts per setting on open, clean, sampled and burst, both seats. Scores give half credit to draws. Intervals resample layouts inside each opponent and setting.

| Policy | Wins / losses / draws | Score | Difference from Vortex in points |
| --- | ---: | ---: | ---: |
| Original Vortex | 122 / 4 / 2 | 96.09% | Reference |
| Larger Double Q | 119 / 3 / 6 | 95.31% | −0.78 [−2.73, 1.17] |
| Larger Monte Carlo | 122 / 3 / 3 | 96.48% | +0.39 [−1.56, 2.73] |
| Defer to pilot | 121 / 4 / 3 | 95.70% | −0.39 [−2.73, 1.95] |
| Double Q with double the margin | 119 / 5 / 4 | 94.53% | −1.56 [−3.91, 0.78] |

The learned arms here all use attention and a GRU. Each interval spans zero. The broader encoder comparison uses separate opponents, ten settings and 1,280 games per player.

From `rikhil/` use a clean results directory, CPU PyTorch and NumPy. All commands below run locally.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/trim/data.js run trimlarge
for variant in both gru attention mlp
do
  python3 -B season7/gust/fit.py trimlarge --variant "$variant" --count 2
  node season7/trim/study.js export trimlarge "$variant" 2
done
python3 -B season7/expectile/train.py trimlarge --count 2
node season7/expectile/archive.js export trimlarge
node season7/gannet/trim.js run larger components
node season7/gannet/trim.js report larger components
node season7/gannet/trim.js run likelihood
node season7/gannet/trim.js report likelihood
node --test --test-concurrency=1 test/trim-large.test.js test/trim.test.js
```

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
