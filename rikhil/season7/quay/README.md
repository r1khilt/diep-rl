# Quay

Quay is an offline Factory controller. It uses its own legal build, the public map side and rounded delivered camera observations. All variants use primary fire. Neither simulator state nor the opponent label enters the controller. The [original selection](local.json) and subsequent balanced search are separate experiments.

## Controller

Citadel estimates firing times from a minion's first sighting. That estimate can drift as the turret cycles. Quay associates new small friendly rounds with the nearest plausible muzzle position one tick earlier. A shot can update one minion's estimated phase, and a tracked pellet never restarts its clock. Before observing a shot, Quay starts with the first sighting and the nominal reload period.

For each possible release, the controller predicts motion of the turret, projectile and opposing tank. A shared cursor must cover several possible intercepts. Quay tests aim points near those intercepts and in the three ranges where a minion advances, turns or retreats. It scores each direction against the expected perpendicular miss distance and steering value for all current minions. Steering decisions also account for visible projectiles that may cross a minion's path. The default movement comes from Citadel. An optional movement planner compares eight immediate routes, scores likely collisions and estimates how much room remains for a second turn near a wall.

The [balanced variant](balanced.js) introduces a second steering rule. Each minion can stay on its current side of the chase line instead of committing to its original alternating flank assignment. The desired depth can also oscillate. The controller can widen the estimated firing window after a gap in the delivered tick sequence. No named policy, seed, transport flag or simulator name selects the rule.

## First experiment

Training used Helm and Bolt. The first development screens played 336, 450 and 432 games. In the initial screen the default Quay won 15 of 24 against Helm, compared with Formation's eight and Citadel's six. Shifting the controller's firing estimate by a single tick lost all 24 games in one direction. The small screen exaggerated the subsequent gain.

Five generations with 14 candidates played 1,484 more games. The population evolved legal stat allocations and aim, movement and steering settings. The [selection round](selection.json) played 448 games, including the baseline. The fixed Shield variant won 40 of its 56 games, ahead of every submitted evolution winner. The resulting build is 0/7/7/7/5/0/7/0 in server stat order.

[Confirmation](paired.json) used eight new starts in each of five conditions with both seats. Counts are wins / losses / draws from the Factory perspective.

| Opponent | Formation | Citadel | Original Quay |
| --- | ---: | ---: | ---: |
| Helm | 21 / 59 / 0 | 19 / 61 / 0 | 34 / 45 / 1 |
| Ribbon | 21 / 59 / 0 | 19 / 61 / 0 | 34 / 45 / 1 |
| Harbor Strict | 14 / 66 / 0 | 10 / 70 / 0 | 1 / 79 / 0 |

Helm and Ribbon produced identical results, game lengths and final health values on every paired game. Their extra recognition logic requires a round opponent body. Counting them once leaves only half a point of improvement over Formation in 160 games. Harbor was held out of the first selection. The original model failed against it, including on clean starts. In the lag condition the original model lost all 48 games.

The [first ablation](ablate.json) used 400 games. Original Quay won 13/80, leaving the selected stat allocation with ordinary aim won 6/80, and applying Quay aim only on predicted release ticks won 10/80. Inferring the clock only from first sightings won 16/80. This did not establish that the shot-based timing estimate improves outcomes. A [separate transport probe](native.json) used the adjacent simulator's two-tick sampling and command delay. In 12 games per variant and condition, the original Quay lost all 12 native games and all 12 games with corrected spawn flags. A four-tick estimate with a wider firing window won three and six respectively. The small native sample informed the later design.

## Second experiment

The original Harbor failure motivated a separate [456-game screen](probe.json) of flank and depth targets. A pair of moving targets worked better than driving the minions toward the body. The strongest first-screen candidate won 13/24 against Harbor where Formation won 2/24. Harbor entered development at this point. Treat the following comparisons against Harbor as new starts against a known rival.

The [balanced search](balanced-trial.json) played 1,284 games, emphasizing Harbor over Helm three to one in the schedule. The [selection round](choice.json) played 640 games. A hand-specified variant called Pulse won 32 of 64 against both pilots combined. This was the best selection fitness among the submitted candidates. The strongest evolution candidate won 31 and drew one. The [locked balanced model](balanced.json) uses Formation's 5/7/7/7/7/0/0/0 build, steers minions toward flanking points 178 pixels to either side of the chase line, oscillates depth with amplitude 140 and estimates a wider release window when observations skip ticks.

### New starts

[The balanced confirmation](balanced-paired.json) used 12 new starts in each of five conditions, with both seats. A win earns one point and a draw earns half. Uncertainty intervals resample whole starts within each condition, keeping opponents and seats together.

| Opponent | Formation | Balanced Quay |
| --- | ---: | ---: |
| Helm | 27 / 93 / 0 | 62 / 58 / 0 |
| Harbor Strict | 10 / 109 / 1 | 40 / 80 / 0 |
| Tidal | 10 / 109 / 1 | 40 / 80 / 0 |
| Helm and Harbor, each counted once | 37 / 202 / 1 | 102 / 138 / 0 |

Tidal and Harbor produced identical game lengths, results and final health against both Factory pilots in every comparison. Counting them once raises the Factory score from 15.6% to 42.5%, a paired gain of 26.9 percentage points [19.4, 34.0]. Formation and Balanced Quay use the same stat allocation. Both now-tested opponents were known to the second search. Quay remains an underdog against Harbor and has only a narrow winning record against Helm on these starts.

A [360-game follow-up](balanced-ablation.json) varied one setting at a time on 18 new starts against Helm and Harbor. The selected model won 23/72. Dropping the oscillation won 32/72, disabling the new flank rule won 23/72, using first sightings alone won 19/72 and ignoring the cadence adjustment won 21/72. Most of the fixed-depth improvement came from games with jitter. These results support the overall package compared with Formation. They leave the individual contributions uncertain.

The [fresh jitter check](cadence.json) did not confirm the fixed-depth advantage. On 24 more starts, the balanced model won 32/96. Turning off oscillation at the first frame gap won 26/96, a change of −6.3 points [−22.9, 10.4]. Falling back entirely to Citadel's control won 12/96. Helm and Harbor produced the same aggregate record for each model in this particular condition. The selected model remains unchanged.

The [second-engine follow-up](balanced-native.json) reused the 12-game panels in the first transport probe. Balanced Quay won six games each in the native, settled and sampled conditions, plus four under burst loss. The faster last-generation pilot won five, eight, seven and three respectively. These are diagnostics on repeated starts. The native probe compiles the adjacent sibling simulator in memory, applies isolated spawn streams, and uses the sibling camera sensor and delayed scripted queue for both seats. The settled variant additionally clears the two cameras' transient deletion flags. The sampled and burst conditions use the primary simulator. See the [Formation notes](../formation/README.md) for the channel settings.

## Reproduction

Run from `rikhil/`. These commands need the primary simulation dependencies. They print result JSON to standard output. Redirect each run to the corresponding file to feed the next stage when reproducing from scratch. The checked-in results already supply those inputs.

```sh
export S4_MAX_WORKERS=2
node --test test/quay.test.js
node season7/quay/smoke.js
node season7/quay/screen.js
node season7/quay/refine.js
node season7/quay/gear.js
node season7/quay/train.js 925150000 5 14 7 12
node season7/quay/select.js
node season7/quay/evaluate.js
node season7/quay/evaluate.js season7/quay/local.json 929350000 5 standard,open,physics,lag Helm,Harbor Quay,Build,Timer,Birth,Fallback
node season7/quay/probe.js
node season7/quay/balanced.js local 925205000 4 18 6 10
node season7/quay/choose.js
node season7/quay/evaluate.js season7/quay/balanced.json 929480000 12 standard,arena,open,lag,physics Helm,Harbor,Tidal Formation,Quay
node season7/quay/evaluate.js season7/quay/balanced.json 929510000 6 standard,open,lag Helm,Harbor Quay,Flat,CrossOff,Birth,NoTiming
node season7/quay/evaluate.js season7/quay/balanced.json 929540000 24 lag Helm,Harbor Quay,Steady,Fallback
```

The first search result goes in `trial.json`. The first selection result goes in `selection.json` and its `best` field becomes `local.json`. The second screen (`probe.js`) feeds `probe.json`, the balanced search feeds `balanced-trial.json`, and the second selection feeds `choice.json`. Its `best` field becomes `balanced.json`. Evaluation outcomes iterate over conditions, starts, opponents and seats, in that order. Wall-clock measurements vary.

For the optional sibling probe run both commands with the adjacent checkout available.

```sh
S4_MAX_WORKERS=2 node season7/quay/native.js
S4_MAX_WORKERS=2 node season7/quay/native.js balanced
```

### Scale runs

The first adapter uses the original Helm and Bolt schedule. The separate balanced adapter emphasizes Harbor Strict. Both use the primary engine only. Each saves cumulative usage, history, elites and a separate best model under `runs/s7/`, including intermediate checkpoints after each screen and selection. A partially completed stage contributes to usage but cannot replace the last selected model. The adapters stop dispatching work after 3,795 seconds and exit by 3,800 seconds. Example commands for a dedicated 14-worker machine follow.

```sh
S4_MAX_WORKERS=14 node season7/quay/cloud.js quay-fit 925500000 36 56 24 48
S4_MAX_WORKERS=14 node season7/quay/balanced.js quay-balanced-fit 925700000 36 56 24 48
```

The five numbers specify the first seed, generations, population, screening pairs and second-stage pairs. The leading fifth of each population advances with the incumbent and best Helm score. Selection combines 24% screening fitness and 76% fresh second-stage fitness. A small final-health term breaks many ties. The original search also rewards early finishes. The balanced search emphasizes the weaker of its two matchup scores. These commands define additional experiments. The local tables above use the smaller searches.
