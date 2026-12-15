# Tactical options for a frozen pilot

Pulse tests whether the recurrent [memory controller](../memory/README.md) can select effective maneuvers in difficult Spread Shot mirrors. The base is Cross with the Crush response and jitter-only Phase adjustment. All options preserve the underlying pilot outside a visible fan. Enabling the module requires the pilot to observe both a large center and a pair of distinct small projectiles near the rival. No server labels enter the policy. Option zero leaves every command unchanged.

The 11 choices are the pilot, six relative movement strategies and four aim variants. If the pilot detects irregular timing, it retains control of aim. The learned agent makes a decision every 32 ticks and updates its tracking every delivered frame. During training it samples at the same cadence even if the current observation prevents action. This keeps early recurrent states consistent with deployment. The learner receives signed outcomes, a small draw penalty and normalized changes in health. The actor receives its own visible health.

## Training

The recipe uses 256 updates of 64 games, both seats on each of 8,192 starts, an identical opponent schedule per arm, a 900-tick limit, 32 hidden units and four optimizer passes. The PyTorch arms are object attention plus GRU, GRU alone and a residual MLP. The original JavaScript PPO optimizer uses the same 11 options. Run from `rikhil/` with PyTorch and NumPy installed for the Python commands. Substitute `cpu` for `mps` on machines without Apple GPU support.

```sh
node season7/pulse/recipe.js
for arm in both gru mlp
do
  python3 -B season7/memory/train.py pulse-$arm $arm --device mps --config runs/s7/pulse-in.json --workers 11
done
node season7/memory/control.js pulse-control runs/s7/pulse-in.json
```

The tactical controller and the older general-purpose correction scheme share their feature encoder and learner. Their action meanings differ. Always preserve the exported `scheme` field with a Pulse checkpoint.

## Final checkpoints

Training used 65,536 games. The [separate comparison](../../dashboard/s7-pulse.json)
used the last checkpoint of each run and the unchanged pilot. Each played
12 opponents, five conditions and 32 starts per condition in both seats,
for 3,840 games per controller. Six opponents were excluded from these
training runs. They can still share components with training opponents.
Each evaluation game ends at a knockout or 1,500 ticks. Draws receive
half credit.

| Controller | Wins | Losses | Draws | Points | Excluded opponents | Median µs | 99th µs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Frozen pilot | 1,490 | 333 | 2,017 | 65.07% | 68.20% | 7.13 | 17.92 |
| Original PPO | 1,586 | 386 | 1,868 | 65.63% | 69.48% | 8.17 | 38.50 |
| Residual MLP | 1,490 | 333 | 2,017 | 65.07% | 68.20% | 8.25 | 37.54 |
| GRU | 1,490 | 333 | 2,017 | 65.07% | 68.20% | 8.21 | 45.88 |
| Attention and GRU | 1,451 | 319 | 2,070 | 64.74% | 67.68% | 8.25 | 65.58 |

Original PPO gained 0.56 percentage points over the pilot [−0.90, +2.01].
Attention and GRU scored 0.89 points below original PPO [−2.34, +0.51].
Intervals resample 160 common starts within condition, preserving both seats
and all 12 opponent results. These estimates condition on one training run
per arm. They do not establish a winner.

The MLP and GRU matched every pilot result. On separate fixed traces both
picked option zero on all 384 decisions. The attention and GRU model
selected short lead 44 times and changed 10.49% of delivered commands.
Each latency estimate covers 108,000 warmed JavaScript calls, including
the pilot. Training continued on the Mac during measurement. The numbers
above apply to the original Cross, Crush and Phase pilot. The
[arena version](../../models/pulse.json) uses the same learned weights
on Kestrel. That changes the experiment.

```sh
for arm in pilot control mlp gru both
do
  node season7/pulse/arena.js prepare "$arm"
  node season7/cross.js pulse-test-$arm runs/s7/pulse-test-$arm-in.json 622000000 32 1500
done
node season7/pulse/arena.js report
```
