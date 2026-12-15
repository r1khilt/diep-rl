# Open-class training

Run these commands from `rikhil/` after [setup](../README.md#setup). The recorded experiments used Node 26.5.0. Inference and the original PPO trainer require no cloud account or Python package. The simulator runs in memory. Each game resets policy memory and the random stream. Saved stat arrays use server order, the reverse of the in-game display.

## Reproduce Pioneer

```sh
S7_STOP_AT=204 node season7/train.js reproduction season7/recipes/pioneer.json
node season7/reproduce.js
```

The recipe embeds the starting pilot and its opponents. The original run had 340 updates with 128 duels per update. Its learning rate decays over that full schedule. Stopping at the saved third checkpoint preserves the schedule. Omit the stop setting to train all 340 updates. The comparison checks rounded weights and replays 72 games against six public opponents. The worker pool defaults to five. Set `S4_MAX_WORKERS` for a larger local run.

**Reproducibility depends on the runtime.** The Linux x64 training run and the Apple Silicon rerun agreed on game records through update 9. At update 10 they produced 29,584 and 29,531 ticks respectively. Replaying the original packaged trainer on the Mac also produced 29,531 ticks. Small numerical differences in policy updates can compound during sampled self-play. At update 204, 69 of 72 cross-platform replay outcomes or durations differed. The published league uses [the Linux checkpoint](../models/pioneer.json). The checker selects [the Mac checkpoint](../models/pioneer-arm64.json) on arm64 and the Linux checkpoint on x64. Run `node season7/reproduce.js reproduction pioneer` to force the original reference. It exits nonzero on any changed outcome or duration, or a maximum weight difference above 0.00001.

A two-layer network turns 42 camera features into independent movement and aim choices. It selects an option every few ticks while the pilot keeps steering between decisions. PPO uses a clipped policy loss and generalized advantage estimation. Health changes and outcomes supply training rewards outside the agent. At inference, no labels are collected. Version 2 uses 68 features and adds more drone guidance actions. The optional `hard` setting puts more weight on recent losses while keeping a uniform fraction of opponent draws.

## Run independent challengers

```sh
node season7/striker/challenge.js
node season7/cross.js striker-local runs/s7/striker-check.json 318000000 4 1500
node season7/flock/train.js flock-local 218000000 mirror 5 12 8 12 120
node season7/oracle/config.js oracle-public snow 460000000 smoke q public
node season7/oracle/train.js oracle-public runs/s7/oracle-public-in.json
```

The first pair of commands benchmarks three Spread Shot policies. The Flock controller tracks drone momentum and learns settings by population search. Oracle replays alternative actions from the same start. Its Q-learning mode compares learned values, a student trained from action preferences and the matched rollout estimator. These short runs verify the pipeline. Use longer schedules for model selection.

## Evaluation

A knockout earns one point, a draw half a point and a loss zero. A time limit never awards a win on remaining health. The first PPO comparison selected one of five checkpoints using 120 games each. Each selected network and the same pilot without it then played an identical panel of 420 games. The [dashboard](../dashboard/series7.html) reports separate wins, losses and draws. The [intervals](stats.js) resample starts with both seats kept together.

The main engine is the pinned upstream checkout. `standard` uses centered starts, `arena` uses off-center starts, `open` varies spacing, `lag` delays observations and actions, and `physics` perturbs four constants by up to 5%. The normal horizon is 1,500 ticks at 25 ticks per second. Search rounds may use shorter horizons.

[The second evaluator](away.js) compiles the sibling simulator in memory. Both agents decide every two ticks with a two-tick input delay. The main comparison leaves its camera flags untouched. In this version, initial automatic drones can lose their team and damage their owner. A separate `settle` diagnostic clears the temporary camera flag for both players. The local `arrival` stress case reproduces that opening behavior for training. It is excluded from the normal five-mode scoreboard.

The sibling's final PPO Booster is a separate test from the older fix3 benchmark. The primary simulator sends packet inputs for camera controllers and writes direct inputs for Booster. Their movement timing can differ by a tick even in the arrival stress case. In the sibling simulator both follow native queues. Its input format lacks the alternate button. The evaluator reports any dropped alternate inputs for policies that use it. To run the optional head-to-head check, use a Python environment with PyTorch and NumPy to export the supplied checkpoint.

```sh
python3 versus/export.py --ckpt ../danny/models/final_latest.pt --out runs/s7/final-boost
```

All intermediate files under `runs/` stay local. Each deployable agent consists of its saved JSON and the tracked JavaScript code. No model switches tank class or stats during a game.
