# Tiller · learning a response to Factory

Can a recurrent policy learn to steer a Spread Shot pilot around Factory minions? We compared two training methods with the same initial weights, simulator starts, opponent rotation and four independent continuations per seat. **PPO beat the frozen pilot by 2.00 points in the second large run**. The first large run was inconclusive. We archived the checkpoints and paired outcomes for [the short run](pilot.json), [the first large run](scale.json) and [an independent repeat](repeat.json).

## Held-out games

Every entry played both seats on each start. The 12 settings include regular delivery, half-rate frames, action delay, burst loss and timing jitter. Six Factory policies were used for training. Another six first appeared in evaluation. The entire evaluation uses new starts. Each draw earns half a point.

| 52,224 training games per learner | Wins | Losses | Draws | All 3,456 games | Six held-out rivals | Difference from pilot, points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sextant GRU | 2,812 | 634 | 10 | 81.51% | 83.85% | — |
| Fixed Shield | 2,729 | 717 | 10 | 79.11% | 81.25% | −2.40 [−3.46, −1.35] |
| PPO | 2,822 | 632 | 2 | 81.68% | 83.48% | +0.17 [−0.87, +1.23] |
| Group | 2,824 | 623 | 9 | 81.84% | 84.26% | +0.33 [−0.30, +1.00] |

Group gained **0.16 points** over PPO [−0.81, +1.14]. Intervals resample the 1,728 paired starts 4,000 times, keeping seats together within each rival and setting. They measure uncertainty over those starts. Independent fits can vary. This test covers the Sextant GRU baseline. It gives no direct evidence of a gain over Windrose.

### Independent repeat

We changed the initial network seed, all training starts and all evaluation starts. We held the 544 updates, opponent identities, group size and settings fixed.

| Second fit, 52,224 games per learner | Wins | Losses | Draws | All 3,456 games | Six held-out rivals | Difference from pilot, points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sextant GRU | 2,772 | 682 | 2 | 80.24% | 81.80% | — |
| Fixed Shield | 2,696 | 754 | 6 | 78.10% | 79.25% | −2.14 [−3.17, −1.13] |
| PPO | 2,841 | 613 | 2 | 82.23% | 83.91% | +2.00 [+1.23, +2.73] |
| Group | 2,813 | 640 | 3 | 81.44% | 82.81% | +1.20 [+0.29, +2.08] |

PPO gained 2.11 points on the six held-out rivals [+1.10, +3.12]. The direct difference between Group and PPO was −0.80 points [−1.77, +0.16]. Neither large run separated the two estimators. Choosing the top checkpoint after comparing both fits would require another independent test.

### Short run

With just 6,144 training games per method and 1,152 evaluation games per arm, Group scored 77.04%, PPO 82.07% and the pilot 83.07%. The paired Group advantage over PPO was −5.03 points [−7.03, −2.99]. The training volumes use separate starts and horizons. The best fixed alternative in the 1,584-game [screen](screen.json) was Shield.

## What was learned

* The [policy](index.js) has 11 choices. It can leave the entire pilot action alone or change steering, formation avoidance and aim. When Factory units are visible, a new choice is available every 40 ticks. Between choices it continues to process delivered frames. Action selection at test time is greedy.
* The [network](../memory/model.py) receives 40 camera-derived features, including own health fraction and a recent damage estimate, plus up to 16 relative object vectors of length 16. Two attention heads pool the masked set. A residual MLP and 32-unit GRU supply temporal context. Simulator health and the final result enter the reward only.
* Every group has a fixed seed, seat and rival. Its members have separate policy randomness. The [rollout host](rollout.js) asserts equal observations before the first decision. Each action receives a reward for the net change in fractional health multiplied by 0.22. The last action also receives +1, 0 or −1 for the match outcome.
* [PPO](https://arxiv.org/abs/1707.06347) uses a critic, discount 0.991 and [generalized advantage estimation](https://arxiv.org/abs/1506.02438) with lambda 0.95. Group uses a [leave-one-out baseline](https://arxiv.org/abs/2402.14740). Each trajectory's undiscounted return is compared with the average of the other three. The same advantage applies to all its decisions. There is no critic loss for Group. Both use the clipped action likelihood ratio, an entropy bonus and up to three epochs per update. Group therefore tests a clipped adaptation of the estimator.
* Of the 12,994 active groups per learner in the first large run, 2,771 PPO groups and 3,709 Group batches contained more than one terminal outcome. Health rewards can also distinguish games with equal outcomes. The JS and Python selected-action log probabilities are checked before optimization.
* [Timing](cost.json) used the same 5,491 delivered frames over nine passes on this host. Median CPU per frame was 24.11 microseconds for Sextant GRU, 27.39 for Shield, 28.18 for PPO and 27.40 for Group. These are controller times with no simulation or model loading.

## Reproduction

Work from `rikhil/` after [setup](../../README.md#setup). The archived [audit](archive.js) checks both training schedules, numerical checks, activation counts, fixed-action selection, checkpoint hashes and paired scores without private runs. The optional replay runs all archived evaluation games and requires exactly matching records.

```sh
node --test test/tiller.test.js
node season7/tiller/archive.js verify pilot scale repeat
S4_MAX_WORKERS=1 node season7/tiller/archive.js replay scale
node season7/tiller/cost.js
```

For fresh training, use a Python environment with NumPy and PyTorch. These checkpoints used PyTorch 2.15.0 on CPU. From a clean output directory run

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 S4_MAX_WORKERS=1
python3 -B season7/tiller/test_train.py
node season7/tiller/recipe.js pilot scale repeat
node season7/tiller/panel.js screen run
for stage in pilot scale repeat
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

## Does the gain carry over to Windrose?

We kept each trained network frozen and changed its pilot to [Windrose](../windrose/README.md). All five arms faced six different Factory controllers on 1,512 new starts across 14 settings. These include the later Pincer checkpoint, Osprey, Kitehawk and three mutated Wild pilots. Some share ancestors with training opponents.

| Controller | Wins | Losses | Draws | Score | Change from Windrose in points |
|---|---:|---:|---:|---:|---:|
| Windrose | 2,393 | 621 | 10 | 79.30% | Reference |
| PPO, second fit | 2,406 | 615 | 3 | 79.61% | +0.31 [−0.55, +1.17] |
| Group, second fit | 2,387 | 633 | 4 | 79.00% | −0.30 [−1.36, +0.74] |
| PPO, first fit | 2,397 | 625 | 2 | 79.30% | 0.00 [−1.11, +1.11] |
| Group, first fit | 2,378 | 641 | 5 | 78.72% | −0.58 [−1.37, +0.20] |

No gain was established for Windrose on this [transfer set](transfer.json). Both the pilot and opposition changed, so the result cannot isolate the reason. We kept the learned responses separate. The tests replay both seats in the original rollout host and in the normal agent registry.

```sh
node --test test/tiller-transfer.test.js
node season7/tiller/transfer.js show
S4_MAX_WORKERS=2 node season7/tiller/transfer.js run transfer
```

The last command regenerates all 15,120 matches and replaces the local comparison file. Run it in a disposable checkout.
