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
