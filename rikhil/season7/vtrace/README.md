# V-trace for Spread Shot

This experiment targets Bolt and other Spread Shot controllers in the offline duel simulator. It tests whether a controller can find opportunities to make progress while keeping the frozen Striker pilot available for defense. The pilot controls movement and aim on every frame without a recent visible fan of small round projectiles. A recent drone, large projectile or square enemy body also disables learned intervention.

The new controller uses two 32-unit hidden layers, a value head and two policy heads. It chooses one of seven movement commands and one of six aiming strategies every 32 eligible game ticks. The 42 combinations include leaving either or both controls with Striker. Aggressive movements retain part of the frozen controller's suggested dodge. The targeting options vary the lead time and angle of each staggered shot.

The 48 inputs include visible attack and defense strengths in three lanes between the players. Each lane splits the projectiles approaching the target from those still far away. The other features include estimated relative velocity, distances to boundaries, prior commands, own health and the timing of friendly volleys. All controller inputs come from the rounded delivered camera, the player's own equipment and the public arena size.

## Learning

Each game contributes complete sequences of decisions. The behavior policy samples both heads, and the record stores their joint log probability. Training combines the fresh sequences with two sampled older games per fresh game from a rolling buffer of 20 batches. Before each update the trainer computes current policy probabilities and state values for the entire sequence.

For each option, the evaluator rewards the change in normalized health balance and the terminal result. A timeout costs 0.025 during training. Future rewards are discounted by elapsed simulation ticks, including gaps in visibility. V-trace clips the ratio of current to behavior probability, corrects multi-step value targets backwards in time and uses the corrected next value for the policy gradient. A single minibatch update treats the corrected targets as constants. Replayed sequences get new targets at each use.

The simulator supplies hidden health and results to the evaluator only. Deployed policies choose the most probable commands deterministically and carry no exploration seed. The learned controller can fail against unfamiliar styles and the offline dynamics may differ from other environments.

## Run locally

From `rikhil/` with the simulator dependencies installed, run the unit tests, train a short policy and compare it against the fixed controls.

```sh
node --test test/vtrace.test.js
node season7/vtrace/config.js vtrace-pilot plate 455200000 pilot
S4_MAX_WORKERS=3 node season7/vtrace/train.js vtrace-pilot runs/s7/vtrace-pilot-in.json
S4_MAX_WORKERS=3 node season7/vtrace/evaluate.js vtrace-eval runs/s7/vtrace-pilot.json runs/s7/vtrace-pilot-in.json 452000000 4 1200 Bolt,Breach,Student,Fort Bolt,core,focus,model,a21
```

The config arguments are output stem, profile, seed and scale. The profiles are `bolt`, `lake`, `plate`, `runner` and `heavy`. Plate transfers one point of Bolt's maximum health to body damage. All builds keep Spread Shot and the same legal 33 stat points for the entire game. The scales are `smoke` (3 iterations), `pilot` (28), `small` (180) and `full` (750).

The trainer writes `runs/s7/<name>.json`. The `usage` field counts actual simulations and ticks. The `collected` field counts fresh decisions. The `samples` field also includes decisions from replay. The `archive` contains periodic proposals. The `model` field holds the accepted checkpoint or the original controller if none passed validation. The `current` field always holds the latest neural controller. Validation compares the candidate with the incumbent over the same two-seat schedule. Remaining normalized health adds a small ranking bonus. The final evaluation uses one point per win and half a point per draw with no health adjustment.

The evaluation arguments after the config file are the first held-out seed, repetitions, tick limit, opponent names, method names and optionally a comma-separated list of conditions. Each opponent and mode gets its own fresh starts, with both seats played on each start. The evaluator rejects overlap with the run's training and validation range. Paired bootstrap intervals resample complete starts within each condition. Equal policies run only once and appear in `aliases`.

* `Bolt` uses Sieve with the Factory response enabled.
* `core` uses the trained player's exact stats and frozen Striker profile.
* `focus` is fixed action 7, combining the frozen movement with precisely stacked volleys.
* `a21` fixes movement to the frozen controller and uses a shorter lead with a wider angle correction.
* `model` uses the selected controller. Use `current` for the final iterate or `r0` for the first proposal.

## Larger CPU run

The full configuration schedules 72,000 training games and 6,000 validation games. Each generation increases the tick limit during the first half of training. An optional `seconds` field ends training after the current iteration and a final checkpoint comparison. Use the assigned worker count on the host. The trainer needs its generated config and normal simulator files. Include `season7/student/local.json` when evaluating against Student.

```sh
node season7/vtrace/config.js vtrace-plate plate 405000000 full
S4_MAX_WORKERS=8 node season7/vtrace/train.js vtrace-plate runs/s7/vtrace-plate-in.json
S4_MAX_WORKERS=8 node season7/vtrace/evaluate.js vtrace-plate-test runs/s7/vtrace-plate.json runs/s7/vtrace-plate-in.json 451000000 8 1500 Bolt,Breach,Student,Fort,Prism Bolt,core,focus,model,current
```

## Optional replay ablation

To isolate the effect of adding replay to each rollout batch, generate two configs with the same training seed and append `fresh` or `replay` to the usual arguments. Both disable self-play and separate the randomness used for schedules from the randomness used for the updates. This keeps training starts, opponent identities, modes, exploration random streams and validation opponents aligned. The replay condition spends more optimization steps per simulator game. This comparison holds the simulator budget fixed.

```sh
node season7/vtrace/config.js vtrace-fresh plate 415000000 pilot fresh
node season7/vtrace/config.js vtrace-reuse plate 415000000 pilot replay
```

Train each config with the usual command. Evaluate both at the same new seed with the same method list. Use `current` to compare the final networks separately from checkpoint selection.
