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
python3 -B versus/export.py --ckpt ../danny/booster/models/final_latest.pt --out runs/s7/audit-latest
cmp runs/s7/final-boost.f32 runs/s7/audit-latest.f32
cmp runs/s7/final-boost.json runs/s7/audit-latest.json
node season7/audit/away.js
python3 -B versus/export.py --ckpt ../danny/booster/models/final_latest.pt --check runs/s7/audit-observations.json > runs/s7/audit-logits.json
node season7/audit/logits.js
```

The probe checks that passive logging of the action queues and PPO
observations leaves the full sampled replay unchanged. It checks both
queues' timing, all 59 scripted opponent builds and the count of dropped
right-click requests. A policy relying on repel cannot use that action in
the independent interface. The native PPO receives richer observations,
including exact visible velocities, tank class, health and time remaining.
Only the outside policy receives the rounded camera interface.

### Swapping roles

The first evaluation used the Booster's default first slot. The optional `bothSeats` setting adds a second game for each seed and routes PPO to the second slot using its own observation row, native queue and loadout. `node season7/audit/roles.js` checks positions and controller assignments in both orders. `node season7/away-run.js role runs/s7/role-in.json` runs the comparison. Each output keeps the two records separate as `head` and `reversed`. The script panel is disabled in that job, so use only those head-to-head records.

Run `node season7/audit/role-report.js prepare` before the role comparison to write its exact inputs, then `node season7/audit/role-report.js` after it to validate the schedule and produce the [compact report](../../dashboard/s7-roles.json). All four candidates faced update 4,882 of the sibling PPO Booster in 200 starts, once in each slot. The two seats share their initial draw. Results below are from the candidate’s perspective, with wins, losses and draws in that order.

|Player|First slot|Second slot|Combined|
|---|---:|---:|---:|
|Dance|200–0–0|200–0–0|400–0–0|
|VTrace|199–0–1|200–0–0|399–0–1|
|Cross|199–0–1|200–0–0|399–0–1|
|Echo|200–0–0|199–0–1|399–0–1|

This panel is nearly saturated and does little to distinguish the four controllers. It tests only one external checkpoint. The samples do not support a general claim about other opponents or public games.
