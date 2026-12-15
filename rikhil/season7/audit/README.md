# Offline evaluator checks

Run from `rikhil/`. These probes do not write models or change the game
source. They require the corresponding local archives for retrospective
checks. The independent simulator and final checkpoint are optional
sibling dependencies.

```sh
node season7/audit/timing.js
node season7/audit/visible.js
node season7/audit/records.js
```

- Timing compares the primary arrival-mode replay with an independently
  scheduled direct Booster in both seats. It also checks that a class
  mask does not carry into the next game. Direct movement starts one tick
  before packet movement in the equal-delay probe. The packet client
  interprets movement using the previous tick's flags. The local arrival
  stress case also re-encodes relative aim on the intervening tick.
- Visibility spends the 33 points through ordinary packets along all 48
  upgrade paths, then replays rounded lagged frames with a shifted clock
  origin and duplicates. It uses `runs/s7/elite-in.json`.
- Records recomputes the primary `elite` and independent `elite-away`
  scorecards from the local archives and checks opponent schedules.
  Scripted class means weight each class equally even when a class has
  two builds. The final PPO comparison always puts PPO in slot zero.

## Independent simulator

First export the local checkpoint as described in the Series 7 guide.
Use the following commands with PyTorch and NumPy available.

```sh
python3 -B versus/export.py --ckpt ../danny/models/final_latest.pt --out runs/s7/audit-latest
cmp runs/s7/final-boost.f32 runs/s7/audit-latest.f32
cmp runs/s7/final-boost.json runs/s7/audit-latest.json
node season7/audit/away.js
python3 -B versus/export.py --ckpt ../danny/models/final_latest.pt --check runs/s7/audit-observations.json > runs/s7/audit-logits.json
node season7/audit/logits.js
```

The probe checks that passive logging of the action queues and PPO
observations leaves the full sampled replay unchanged. It checks both
queues' timing, all 59 scripted opponent builds and the count of dropped
right-click requests. A policy relying on repel cannot use that action in
the independent interface. The native PPO receives richer observations,
including exact visible velocities, tank class, health and time remaining.
Only the outside policy receives the rounded camera interface.
