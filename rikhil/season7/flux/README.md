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
