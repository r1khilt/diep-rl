# Lyra learns when to correct Lumen

Lyra chooses between leaving a frozen Spread Shot pilot alone and four changes to its aim. Movement and build remain fixed. A choice lasts at least 64 server ticks. The policy only observes the rounded camera, its own current command and previous choice. Identification of a Spread Shot fan or Factory minion turns off the intervention for the rest of the round. The actions use the released [Kepler](../kepler/) forecast, a linear estimate, or a mixture. The Tree action changes how execution time is estimated.

## What the training data measures

For each start and seat, replay a sampled reference game up to one selected decision. Assert identical observations, times and actions before the decision. Try all five actions there, then use the same pre-sampled continuation rule in every branch. A branch runs to the actual terminal outcome or the 60-second limit. A win pays one, a draw half and a loss zero. This estimates the benefit of a single intervention under a fixed continuation. Applying the result repeatedly can change future observations. The uniform-over-visited-decisions component also depends on the reference length, which can itself depend on earlier actions.

The first collection used 4,780 games for 955 decisions. The second added 17,972 games and 3,593 decisions. Only 480 of the combined 4,548 decisions had different terminal results across actions. Counting those decisions as independent games would exaggerate the sample size. The archives retain every branch result, quantized observation history and four shard digests. Games with no decision are counted once.

## Matched architectures

Each scale trains six models on the same simulator data with three initializations per variant. A 32-unit state embedding includes 82 current and historical features. The attention variants also see up to eight visible objects with ten features each. A learned query attends to valid tokens and adds a 12-dimensional projection back into the state. The GRU variants add their recurrent output to the embedding over up to five observations. These are ordinary residual connections. No model learns attention over layer depth.

The first four models regress each action's return minus the mean across its five branches. Actor computes the expected policy gradient by summing over the five known outcomes and regularizes toward uniform probabilities. Distribution predicts win, draw and loss probabilities per action. The fixed Blend and Tree alternatives use the same activation checks and never learn an action selector.

| Rule | [New variants in familiar classes](http://127.0.0.1:8765/studies.html?study=lyramatched) | [Other classes](http://127.0.0.1:8765/studies.html?study=lyraother) |
| --- | ---: | ---: |
| Lumen | 87.24% | 97.14% |
| Blend | 92.97% | 98.96% |
| Tree | 93.75% | 97.40% |
| Flat | 89.32% | 96.61% |
| Attention | 91.93% | 96.61% |
| Memory | 90.10% | 96.35% |
| Lyra with both | 91.93% | 96.35% |
| Actor | 91.93% | 96.61% |
| Distribution | 92.45% | 97.40% |

Both panels used 192 games per rule, each with 16 rival variants, three timing settings and two starts in both seats. The settings differ between panels. The familiar-class gain for Lyra over Lumen was 4.69 points with a paired 95% interval of [1.30, 8.07]. Resampling entire rivals instead gives [−0.52, 9.90]. [Bot-only frame loss](http://127.0.0.1:8765/studies.html?study=oriondropped) also failed to establish a benefit. Lyra earned 50.87% and Lumen 51.74% over 288 games each. These comparisons leave the best choice open.

[Runtime measurements](cost.json) on 6,546 delivered frames with seven timed passes used the smaller fit, which has the same architecture. Median CPU time per delivered frame was 97.16 µs for Lumen, 126.39 µs for Blend and 129.93 µs for Lyra. The 95th percentile of elapsed time was 359 µs for Lyra. This excludes simulator time and model initialization.

## More irregular cameras

All eleven candidates play each layout in both seats on five camera schedules. The two familiar-class panels contain different mutations of 12 classes, with three opponents per class. The last panel has four variants of each of eight other classes. No exact opponent is in the fitting set.

| Panel | Games per candidate | Lumen | Tree | Lyra | Actor | Cautious |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Repeat](repeat.json) | 1,440 | 93.61% | 96.01% | 95.83% | 95.21% | 96.42% |
| [Check](check.json) | 1,440 | 93.58% | 95.28% | 94.55% | 94.69% | 95.35% |
| [Other eight classes](unseen.json) | 1,280 | 96.64% | 97.38% | 97.54% | 97.85% | 97.38% |

Cautious leads the first two panels. Actor leads the last, by a single point over Memory in 1,280 games. Run `node season7/lyra/recipe.js report repeat check unseen` to inspect all eleven arms and paired differences.

## Reproduce from rikhil/

Node 26.5 and a CPU build of PyTorch with NumPy are sufficient. The two training archives and both trained ensembles are included. A clean checkout can skip collection and refit directly from the archives. The scripts never need cloud credentials.

```sh
mkdir -p runs/s7
node season7/lyra/archive.js verify warm wide
node season7/lyra/fit.js verify warm
node season7/lyra/fit.js verify wide
node season7/lyra/recipe.js report trial matched other
node --test --test-concurrency=1 test/lyra.test.js
npm run duel -- 1792604018 Hunter arenaLoss 1 60 Lyra
```

To collect and train from scratch, use a clean checkout. A single worker completes the four resumable shards in sequence for each scale. Export checks the PyTorch predictions against the standalone JavaScript implementation. Run the evaluations after both exports.

```sh
mkdir -p runs/s7
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/lyra/scout.js full gaps
for size in warm wide
do
  node season7/lyra/rollout.js "$size" 0 1 2 3
  node season7/lyra/archive.js save "$size"
  python3 season7/lyra/train.py "$size"
  node season7/lyra/fit.js export "$size"
done
node season7/lyra/recipe.js run trial matched other
node season7/lyra/recipe.js cost
```
