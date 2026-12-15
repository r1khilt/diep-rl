# Learning corrections to a frozen pilot

This experiment asks whether a learned controller benefits from seeing individual objects and remembering earlier frames. Each arm leaves the same Spread Shot controller running every tick. Every 16 ticks the network can preserve its command, adjust movement in one of eight directions relative to the rival, or rotate the current aim to change its lead. The base controller continues tracking shots even when corrected. A zero correction reproduces its actions exactly.

## Comparison fixed before scoring

- **Training** uses the [same recipe](../recipes/memory.json) for each arm. There are 128 updates × 64 games, 4,096 common starts played from both seats, and a 640-tick cap. A separate random stream chooses the opponent, mode and sampling seed for each game. The same starts and game counts allow exact schedule comparisons. Actual ticks vary with knockout times. Report both. Outcomes and normalized changes in health balance supply the reward outside the player.
- **Scoring** takes only each run's last checkpoint, with exploration off. All players face the same [16 opponents](arena.js), eight seen during training and eight held out of this experiment. The latter may share underlying controllers with training opponents. Each matchup uses five modes, 20 new starts per mode in both seats and 1,500 ticks per game, totaling 3,200 games per arm. The start ranges begin at 611,000,000 and advance by 10,000 per mode.
- **Uncertainty** uses paired bootstrap intervals over the 100 starting positions, keeping repeated opponents and both seats together within a mode. Estimates condition on one training seed per arm. The training seed and checkpoint selection are separate from the later 100M–199M blind final.
- **Cost** measures CPU time per delivered frame on the same traces, with a warm-up, seven timed passes and no simulation or model loading in the timed section. Tail quantiles include decision frames. The changed fraction counts frames with movement or aim different from the pilot.

| Arm | Policy and optimizer |
| --- | --- |
| pilot | Frozen Sieve with the default Factory response, also called Bolt |
| control | Original JavaScript PPO update and two tanh layers, adapted to the shared 40 inputs and 11 actions |
| mlp | PyTorch PPO with a residual MLP |
| attention | Residual MLP with two-head attention over visible objects |
| gru | Residual MLP plus a GRU |
| both | Object attention plus GRU |
| depth | Both mechanisms plus a learned readout across layers |

The PyTorch arms share the same PPO clipping, four full-trajectory passes, scheduled entropy and learning rate, value loss and gradient clipping. The original optimizer uses 256-decision minibatches. The MLP comparison isolates the changes inside PyTorch. All arms use 32 hidden units, though the parameter count increases when modules are added.

## Run

Run from `rikhil/` with Node and the simulator installed. PyTorch and NumPy are optional dependencies for training and checking the new models. Deployed inference uses JavaScript. Set `--device mps` on an Apple GPU, `--device cuda` on a compatible NVIDIA GPU, or keep the CPU default. A smoke test can use `--updates 2 --batch 8` with a different output name.

```sh
python3 -B season7/memory/check.py
node season7/memory/control.js echo-control
for arm in mlp attention gru both depth
do
  python3 -B season7/memory/train.py echo-$arm $arm --workers 5
done
for arm in pilot control mlp attention gru both depth
do
  node season7/memory/arena.js prepare "$arm"
  node season7/cross.js ablate-$arm runs/s7/ablate-$arm-in.json 611000000 20 1500
done
node season7/memory/arena.js report
```

The JavaScript actor runs in the actual simulator. At every update the Python learner checks the log probability of every sampled command against that actor before taking a gradient step. The standalone check also compares all logits, values and hidden states on random sequences, including empty and padded views, and checks gradients for every parameter tensor.

## Research choices

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) motivates scaled dot-product attention. The actor's state queries up to 16 visible contacts with learned keys and values. Each contact encodes geometry, apparent motion, team and collision timing. The encoder masks padding and includes a zero key and value, allowing empty scenes. It never receives object IDs or privileged health.
- [Cho et al.](https://arxiv.org/abs/1406.1078) introduced the gated recurrent unit. The state resets per match. Backpropagation covers entire games with masked suffix padding. The JavaScript port follows PyTorch's reset, update and new gates.
- [Residual Reinforcement Learning](https://arxiv.org/abs/1812.03201) motivates learning a correction to a working controller. That design is separate from an additive skip within the network and from the attention over contacts.
- [Attention Residuals](https://arxiv.org/abs/2603.15031) concerns combining representations across depth. This small model has only a few useful sources. The depth arm tests a simplified readout over the stem, post-attention state, feed-forward change and recurrent state, using a trainable query against RMS-normalized keys. This is a limited adaptation of the paper.
- [PPO](https://arxiv.org/abs/1707.06347) gives the on-policy comparison. [IMPALA](https://arxiv.org/abs/1802.01561) motivates the separate [V-trace experiment](../vtrace/README.md). [AlphaStar](https://deepmind.google/blog/alphastar-mastering-the-real-time-strategy-game-starcraft-ii/) motivates maintaining diverse opponents and specialist exploiters. The league uses frozen checkpoints, self-play and optional prioritization of recent losses.

The first [Echo checkpoint](../../models/echo.json) is the final `both` model from Apple GPU training, with 12,268 parameters, 8,192 games, 3,320,307 ticks and 208,950 decisions. The maximum absolute log probability error over all updates was 0.00000144 or less. This is an experimental checkpoint. Its strength is evaluated separately from those training games.

```sh
npm run duel -- 65490111 Dance arena 0 60 Echo
```

## Final checkpoints on the matched schedule

The six learners used 49,152 training games in total. The comparison below uses 22,400 separate evaluation games. Each row averages 3,200, including 1,600 against opponents excluded from the training roster. The original PPO column in the [interactive comparison](../../dashboard/series7.html#memory) uses the same action menu as every other model in this study.

|Controller|Wins|Losses|Draws|Score|Unseen score|Mean µs|p95 µs|
|---|---:|---:|---:|---:|---:|---:|---:|
|Frozen pilot|2,105|246|849|79.05%|75.06%|3.60|7.08|
|Original PPO|2,109|319|772|77.97%|72.81%|4.63|14.46|
|Residual MLP|2,169|277|754|79.56%|74.88%|4.71|13.96|
|Object attention|2,111|288|801|78.48%|73.31%|5.76|29.58|
|GRU|2,122|220|858|79.72%|75.22%|4.98|19.08|
|Echo|2,146|242|812|79.75%|74.88%|6.03|34.04|
|Echo with depth readout|2,129|294|777|78.67%|73.78%|5.94|34.50|

Echo gained 1.78 percentage points over the original PPO optimizer and network, with a paired 95% interval of +0.88 to +2.69. Against the frozen pilot its gain was 0.70 points (−0.03 to +1.45). Against the residual MLP it was 0.19 points (−0.69 to +1.06). The latter two comparisons leave the direction uncertain. The GRU alone had the highest score on excluded opponents and lower latency than Echo. The depth readout provided no evidence of a gain in this small model.

Timing covers 45,087 warmed JavaScript calls per arm on an Apple Silicon Mac. A decision happens every 16 ticks. Most frames only update tracking and apply an existing choice. Latency includes the pilot, and system load can affect the measurements. [Full results](../../dashboard/s7-memory.json) include training ticks, decision counts, performance by opponent, interval estimates, timing tails and the share of frames changed.
