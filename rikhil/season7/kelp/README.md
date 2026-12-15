# Kelp · learning from matched alternatives

Kelp compares trajectories that began with the **same opening and seat**. The four fits reuse 104,061 simulator games in the [expanded Trim collection](../trim/README.md#expanded-training). They add no new training games to the ledger. Of the 25,471 openings that reached a decision, 9,104 have at least one pair of different outcomes. The models train on all 30,997 such within-opening comparisons per epoch. A tied pair contributes no gradient.

## Method

The objective adapts [Direct Preference Optimization](https://arxiv.org/abs/2305.18290) to a sequence of tactical choices. Each actor starts from one of two [frozen behavior clones](../expectile/README.md). For a recorded trajectory, compute each chosen action’s log probability under the actor minus that under the frozen clone. Sum accumulates these values. Mean averages over valid steps and multiplies by four, keeping the temperature comparable near the typical length. Each actor sees its own trajectory’s observation history. Changes in the opponent’s response and the subsequent frames are part of the trajectory. This is an offline preference heuristic, with no guarantee of optimal control.

The pair loss favors a larger relative log probability for the trajectory with the higher recorded score. It uses a logistic loss with coefficient 0.6, 4% label smoothing and a 0.025 penalty on divergence from the clone at observed states. Comparisons receive equal weight within each opening and all openings receive equal weight. There are eight epochs, 48 openings per batch and two initializations per objective. Every controller uses entity attention, an ordinary residual connection and a 32-unit GRU.

At deployment the original Trim gate and warmup stay in place. Sum and Mean average the two fitted policies’ logits. The Ratio versions subtract the corresponding frozen clone logits and average over all four networks. The Safe versions add a margin of 0.1 to the fallback action on this four-network scale. The exported decision model reproduced 188 recurrent PyTorch probes in JavaScript to within 0.000001.

## Initial evaluation

In the [ten-way trial](http://127.0.0.1:8765/studies.html?study=kelpfirst), each policy played 192 games, covering eight classes, six settings, two layouts per cell and both seats. MeanSafe won 190 and lost two, versus 187 wins and five losses for Vortex. It converted only **three** results. With ten policies screened and little room to improve, these data are insufficient to select a new champion. Sum and the pure clone each won 185, lost five and drew two.

The [timing replay](cost.json) used 3,665 delivered frames across 16 Vortex streams. The median CPU time per frame was 81.9 µs for Vortex and 81.7 µs for MeanSafe over seven passes. Wall time at the 95th percentile was 170.3 µs and 173.5 µs respectively. These differences can vary with host load.

## Reproduce

From `rikhil/` with the pinned simulator available, the following checks require only the published archives and Node.

```sh
node season7/kelp/archive.js verify
node season7/kelp/recipe.js report first
node --test --test-concurrency=1 test/kelp.test.js
```

For a fresh fit use the [expanded Trim training instructions](../trim/README.md#expanded-training) through the export of the two implicit Q-learning fits. This regenerates the local trajectories, manifest and referenced behavior clones together. CPU PyTorch and NumPy are required. Run these commands before creating the same results in that checkout.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python3 -B season7/kelp/test_train.py
python3 -B season7/kelp/train.py
node season7/kelp/archive.js export
node season7/kelp/recipe.js run first
node season7/kelp/recipe.js cost
```

The independent schedules are `compare`, `replicate`, `transfer` and `broad`. The first keeps all ten policies. The other three retain Vortex, the IQL ratio, the two preference ratios and both margin variants. The original training checksum must match before a local fit can be reused.
