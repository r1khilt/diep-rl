# Tiller · learning a response to Factory

Can a recurrent policy learn to steer a Spread Shot pilot around Factory minions? We compared two training methods with the same initial weights, simulator starts, opponent rotation and four independent continuations per seat. **Neither method established a gain over the frozen pilot** on the larger run. The checkpoints and paired outcomes are available for [the short run](pilot.json) and [the larger run](scale.json).

## Held-out games

Every entry played both seats on each start. The 12 settings include regular delivery, half-rate frames, action delay, burst loss and timing jitter. Six Factory policies were used for training. Another six first appeared in evaluation. The entire evaluation uses new starts. Each draw earns half a point.

| 52,224 training games per learner | Wins | Losses | Draws | All 3,456 games | Six held-out rivals | Difference from pilot, points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sextant GRU | 2,812 | 634 | 10 | 81.51% | 83.85% | — |
| Fixed Shield | 2,729 | 717 | 10 | 79.11% | 81.25% | −2.40 [−3.46, −1.35] |
| PPO | 2,822 | 632 | 2 | 81.68% | 83.48% | +0.17 [−0.87, +1.23] |
| Group | 2,824 | 623 | 9 | 81.84% | 84.26% | +0.33 [−0.30, +1.00] |

Group gained **0.16 points** over PPO [−0.81, +1.14]. Intervals resample the 1,728 paired starts 4,000 times, keeping seats together within each rival and setting. They measure uncertainty over those starts. Independent fits can vary. This test covers the Sextant GRU baseline. It gives no direct evidence of a gain over Windrose.

With just 6,144 training games per method and 1,152 evaluation games per arm, Group scored 77.04%, PPO 82.07% and the pilot 83.07%. The paired Group advantage over PPO was −5.03 points [−7.03, −2.99]. The training volumes use separate starts and horizons. The best fixed alternative in the 1,584-game [screen](screen.json) was Shield.

## What was learned

* The [policy](index.js) has 11 choices. It can leave the entire pilot action alone or change steering, formation avoidance and aim. When Factory units are visible, a new choice is available every 40 ticks. Between choices it continues to process delivered frames. Action selection at test time is greedy.
* The [network](../memory/model.py) receives 40 camera-derived features, including own health fraction and a recent damage estimate, plus up to 16 relative object vectors of length 16. Two attention heads pool the masked set. A residual MLP and 32-unit GRU supply temporal context. Simulator health and the final result enter the reward only.
* Every group has a fixed seed, seat and rival. Its members have separate policy randomness. The [rollout host](rollout.js) asserts equal observations before the first decision. Each action receives a reward for the net change in fractional health multiplied by 0.22. The last action also receives +1, 0 or −1 for the match outcome.
* [PPO](https://arxiv.org/abs/1707.06347) uses a critic, discount 0.991 and [generalized advantage estimation](https://arxiv.org/abs/1506.02438) with lambda 0.95. Group uses a [leave-one-out baseline](https://arxiv.org/abs/2402.14740). Each trajectory's undiscounted return is compared with the average of the other three. The same advantage applies to all its decisions. There is no critic loss for Group. Both use the clipped action likelihood ratio, an entropy bonus and up to three epochs per update. Group therefore tests a clipped adaptation of the estimator.
* Of the 12,994 active groups per learner in the large run, 2,771 PPO groups and 3,709 Group batches contained more than one terminal outcome. Health rewards can also distinguish games with equal outcomes. The JS and Python selected-action log probabilities are checked before optimization.
* [Timing](cost.json) used the same 5,491 delivered frames over nine passes on this host. Median CPU per frame was 24.11 microseconds for Sextant GRU, 27.39 for Shield, 28.18 for PPO and 27.40 for Group. These are controller times with no simulation or model loading.

## Reproduction

Work from `rikhil/` after [setup](../../README.md#setup). The archived [audit](archive.js) checks both training schedules, numerical checks, activation counts, fixed-action selection, checkpoint hashes and paired scores without private runs. The optional replay runs all archived evaluation games and requires exactly matching records.

```sh
node --test test/tiller.test.js
node season7/tiller/archive.js verify pilot scale
S4_MAX_WORKERS=1 node season7/tiller/archive.js replay scale
node season7/tiller/cost.js
```

For fresh training, use a Python environment with NumPy and PyTorch. These checkpoints used PyTorch 2.15.0 on CPU. From a clean output directory run

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 S4_MAX_WORKERS=1
python3 -B season7/tiller/test_train.py
node season7/tiller/recipe.js pilot scale
node season7/tiller/panel.js screen run
for stage in pilot scale
do
  for algorithm in ppo rloo
  do
    python3 -B season7/tiller/learn.py "tiller-$stage-$algorithm" "runs/s7/tiller-$stage-in.json" "$algorithm" --workers 1 || exit 1
  done
  node season7/tiller/panel.js "$stage" run || exit 1
  node season7/tiller/archive.js export "$stage" || exit 1
done
```

The export command replaces that stage's local archive after verification. The trainer saves optimizer and RNG state separately under `runs/s7/`. Supply `--resume` on a matching incomplete run. Numeric differences across platforms or PyTorch versions can change sampled trajectories.
