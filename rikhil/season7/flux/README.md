# Flux

Flux tests whether the choice of learning algorithm changes the value of
a tactical correction on top of [Summit](../../models/summit.json).
The pilot tracks the world each frame. A learner can choose one of
[11 actions](../pulse/index.js) every 48 ticks. It can alter movement or
aim only after recognizing the opposing fan from the camera.

Pulse suppressed aim corrections on a stream of regularly spaced
every-other-tick cameras. Flux enables them after five consecutive
two-tick gaps. A missed delivery with another gap disables that exception
for the rest of the game. The detector cannot infer a constant delay
from cadence. It receives no mode label, opponent ID, seed or queue state.

## Protocol

The [recipe](recipe.js) gives all learners Summit, the same six training
opponents and 10,240 common starts played in both seats. Each arm plays
320 batches of 64 games capped at 1,050 ticks. Half of the training
distribution uses two-tick sampling and two ticks of input delay.
Other draws use standard, arena, open and physics conditions. Actual tick
and decision counts depend on the policy. The frozen pilot costs zero
training games.

The JavaScript PPO baseline retains its original minibatch updates.
The two PyTorch arms have the same [object attention and GRU](../memory/README.md)
with 48 hidden units. One uses clipped PPO. The other learns action
values from replay. Both get the same shaped rewards and observation
features, including geometry and motion for up to 16 visible objects.
This compares complete training procedures under equal game budgets.
Optimizer steps, initial policy biases and compute time differ.

The off-policy implementation adapts
[recurrent Q learning](https://arxiv.org/abs/1507.06527),
[Double Q learning](https://arxiv.org/abs/1509.06461) and
[dueling networks](https://arxiv.org/abs/1511.06581).
It replays full episodes with hidden state reset at the start. The online
network chooses the action at decision t + 3. A slowly updated target
estimates its value. A masked three-decision return stops at the final
reward. The intervening exploratory actions have no trace correction,
which can bias multi-step returns. Online and deployed values for the
sampled actions must agree to within 0.001 before each update.

A 4,096-game [prioritized buffer](https://arxiv.org/abs/1511.05952)
samples games using the maximum and mean absolute temporal difference
errors. We anneal importance weighting toward full correction and
take five gradient updates per new batch. A small log-sum-exp penalty
inspired by [conservative Q learning](https://arxiv.org/abs/2006.04779)
discourages high scores on unobserved actions. This is an online experiment
with replay. It makes no lower-bound guarantee.

## Reproduce

Run from `rikhil/` with Node, NumPy and PyTorch. The default training
device is CPU. Use `--device mps` for Apple GPUs or `--device cuda` for
supported NVIDIA GPUs. The JavaScript runtime needs neither package.

```sh
node season7/flux/recipe.js
node --test test/flux.test.js
python3 -B season7/flux/test_double.py
python3 -B season7/flux/double.py flux-q-smoke both --config runs/s7/flux-smoke-in.json
node season7/memory/control.js flux-control runs/s7/flux-in.json
python3 -B season7/memory/train.py flux-both both --config runs/s7/flux-in.json
python3 -B season7/flux/double.py flux-double both --config runs/s7/flux-in.json
```

Use only the last checkpoint of each complete run for comparison.
The five-update smoke run checks numerical agreement and terminal
handling. It has no role in model selection.

## Matched results

All three training runs finished 320 updates, or 20,480 games each.
We evaluated only the final policies. The two extra Pulse rows use one
previously trained network with either its original or the new cadence
rule. Those two rows are transfer controls. The six rivals excluded from
Flux training could have appeared in other studies.

| Policy | Primary W–L–D | Primary | Excluded opponents | Second simulator | Median / p95 μs |
| --- | --- | ---: | ---: | ---: | ---: |
| Summit pilot | 1,116–427–1,337 | 61.96% | 65.00% | 65.10% | 8.7 / 12.5 |
| [Original PPO](control.json) | 927–370–1,583 | 59.67% | 62.57% | 70.23% | 9.7 / 14.1 |
| [Attention + GRU PPO](both.json) | 974–345–1,561 | 60.92% | 64.83% | 69.53% | 9.7 / 14.1 |
| [Recurrent Double Q](double.json) | 928–424–1,528 | 58.75% | 61.98% | 64.32% | 9.8 / 14.7 |
| Pulse | 1,045–435–1,400 | 60.59% | 64.17% | 65.10% | 9.6 / 18.8 |
| Pulse with new timing | 1,034–443–1,403 | 60.26% | 63.72% | 60.07% | 9.8 / 15.3 |

**Attention and memory did not beat the frozen pilot overall.** On the primary
simulator the recurrent PPO gain over the original PPO was 1.25 percentage
points [−0.54, +2.92]. Against the six excluded opponents it was +2.26
[+0.21, +4.17], while the difference from Summit on those opponents was
−0.17 [−1.98, +1.67]. Recurrent Double Q trailed recurrent PPO by 2.17
points [−3.99, −0.21]. Original PPO won fewer games than Summit but also
lost fewer. The result is sensitive to the half-point draw rule.

The second simulator changed the ranking. Original PPO gained 5.12 points
over Summit [+0.78, +9.46]. Recurrent PPO gained 4.43 [−1.30, +10.07].
The two versions of the second simulator used identical starts. Correcting
the transient initialization flag changed no outcomes on this panel.

The primary panel contains 17,280 games, with 20 layouts per condition
and six conditions. The second simulator uses 24 layouts with both
initialization settings and 3,456 games per setting. All rivals and both
seats share each layout. There are 24,192 test games in total. Each
interval resamples entire layouts within a condition 4,000 times.
The secondary settings are analyzed separately. Differences are exploratory
and condition on one training run per method.

| Trainer | Device | Ticks | Tactical decisions | Parameters | Minutes |
| --- | --- | ---: | ---: | ---: | ---: |
| Original PPO | CPU | 17,996,467 | 380,567 | 4,908 | 16.5 |
| Attention + GRU PPO | Apple GPU | 18,251,649 | 385,787 | 25,308 | 24.4 |
| Recurrent Double Q | Apple GPU | 17,844,079 | 377,703 | 25,308 | 30.8 |

Time includes differently sized rollout pools on a shared machine and is
unsuitable for ranking hardware. The two PyTorch 2.15.0 runs had maximum
rollout agreement errors below 0.000003. Inference used JavaScript and
common camera frames, with two warm-up passes followed by seven timed
passes. Full-rate timings cover 74,410 calls per controller, including
frames on which the tactical learner could take no new decision.
The [archive](../../dashboard/s7-flux.json) also records timing over
20,405 every-other-tick calls per controller and every update's training
counts. These are wall-clock microseconds under concurrent load.

## Evaluation from the published weights

Run the first test command to reconstruct the published comparisons
without training. The remaining commands regenerate the panels. The
secondary evaluation requires the adjacent simulator in the original
workspace. It loads that source locally in memory. Do not redistribute it.
The runner prefers locally trained final checkpoints when present.

```sh
node --test test/flux-archive.test.js
arms="pilot control both double pulse ported"
node season7/flux/arena.js prepare $arms
export S4_MAX_WORKERS=5
for id in $arms
do
  node season7/cross.js flux-test-$id runs/s7/flux-test-$id-in.json 626000000 20 1500
done
node season7/flux/arena.js native $arms
node season7/flux/arena.js report
node season7/flux/archive.js
```

Run this recipe in a POSIX shell with word splitting enabled or pass the
six arm names directly. The JSON stores signed results. Negative duration
denotes a timeout. Primary games are ordered by condition, rival, layout
and seat. Secondary games are ordered by condition, layout, rival and
seat. The [verifier](archive.js) checks training and roster digests, every
published model, training counts, the paired schedules and all intervals.
