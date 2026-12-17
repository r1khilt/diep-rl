# Open-class training

Run these commands from `rikhil/` after [setup](../README.md#setup). The recorded experiments used Node 26.5.0. Inference and the original PPO trainer require no cloud account or Python package. The simulator runs in memory. Each game resets policy memory and the random stream. Saved stat arrays use server order, the reverse of the in-game display.

## Play the latest candidates

Play Factory against [Equinox 7](http://127.0.0.1:8090/play/equinox7/) or try an [identical build](http://127.0.0.1:8090/play/equinox7mirror/). On [new opponent variants](meridian/equinox7/), this speed-seven pilot improved over Azimuth Linear. Linear remained stronger in the mirror comparison. The [Overtime](overtime/) study tests how reallocating build points changes long duels.

For a Factory matchup try [Eddyline Juno](http://127.0.0.1:8090/play/eddylinejuno/). For an Auto Trapper matchup try [Caldera Rank](http://127.0.0.1:8090/play/calderarank/), [Vesper](http://127.0.0.1:8090/play/vesper/) or [Vesper Camera](http://127.0.0.1:8090/play/vespercamera/). [Parhelion](http://127.0.0.1:8090/play/parhelion/) tests the speed-seven mirror specialist with delayed bot commands. See [Caldera](caldera/), [Vesper](vesper/) and [Parhelion](parhelion/) for the training recipes, match conditions and results.

The [mixed-strategy study](metagame/) compares a fixed pilot with a pre-game draw over whole builds. The experiment uses its own round-robin training games.

Run `npm run arena` and open [the local bot list](http://127.0.0.1:8090/bots/). To face [Azimuth Linear](http://127.0.0.1:8090/play/azimuthlinear/), use the speed-two Spread Shot build or [match its speed-seven build](http://127.0.0.1:8090/play/azimuthmirror/). [Azimuth](http://127.0.0.1:8090/play/azimuth/) learns a lateral movement forecast as it plays. See the [head-to-head results](azimuth/) for the strengths and limits of this build.

For a full-rate mirror with identical speed-two builds, try [Helios Press](http://127.0.0.1:8090/play/heliospress/) or [Juno](http://127.0.0.1:8090/play/juno/). For a different matchup, play Auto Trapper against [Juno Late](http://127.0.0.1:8090/play/junolate/) or Gunner Trapper against [Juno Linear](http://127.0.0.1:8090/play/junolinear/) and [Juno Hidden](http://127.0.0.1:8090/play/junohidden/). The Gunner Trapper rooms delay only the bot.

The [Juno ablations](juno/README.md) separate its trap response and movement forecast. [Rollout](rollout/README.md) includes a runnable policy improvement experiment. The [second simulator](helios/README.md) checks whether changes survive a different game implementation. These are development tests in private simulators. Strength against human players in the public game is unmeasured.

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
python3 versus/export.py --ckpt ../danny/booster/models/final_latest.pt --out runs/s7/final-boost
```

All intermediate files under `runs/` stay local. Each deployable agent consists of its saved JSON and the tracked JavaScript code. No model switches tank class or stats during a game.

## New league and learning methods

[The architecture experiment](memory/README.md) compares the original JavaScript PPO optimizer, a residual network, attention over visible contacts, a GRU and a depth readout on the same schedules. [V-trace](vtrace/README.md) uses experience replay. [Student](student/README.md) learns to combine frozen specialists. [Citadel](citadel/README.md) controls Factory minions and [Flock](flock/README.md) works on drone formations.

The [20-opponent league recipe](recipes/elite.json) includes all of its players and rival weights. Each candidate gets 3,200 games over five modes, 16 starts per mode in both seats and the same opponent list. Results are for development and selection. The league includes eight Overlord entries and several close relatives, so its mean depends heavily on performance against drones.

```sh
node season7/cross.js league-replay season7/recipes/elite.json 63710000 16 1500
node season7/oracle/train.js oracle-replay season7/recipes/oracle.json
node season7/oracle/evaluate.js oracle-check runs/s7/oracle-replay.json season7/recipes/oracle.json 492000000 5 1100
npm run duel -- 65301909 Citadel standard 0 60 Dance
```

The exact [Oracle league](recipes/oracle.json) is embedded for the paired training comparison. See [the results](oracle/README.md) and [evaluation checks](audit/README.md). The initial sibling simulator evaluation put the latest Booster in its first slot. The additional role-reversal test maps the same native PPO observation and action queues to the other slot and checks both placements. Its actor also has a different observation representation from the camera pilots. Native and primary scores are reported separately.

## New challengers

[Play Kestrel](nettle/README.md) or try its [Auto Trapper adversary](exploiters/README.md). [Phase](phase/README.md) estimates fan timing from visible projectiles. [Transfer](transfer/README.md) adds targeting and recovery when opponents stay offscreen. [Sync](transfer/latency/README.md) is an experimental extension for fixed latency and packet loss. [Pulse](pulse/README.md) trains recurrent tactical choices, while [Regret](regret/README.md) fits action values from paired simulations that check every prefix.

## Measuring counterplay

[Cross and V-trace](vtrace/README.md) scored 66.13% and 65.13% against five Spread Shot policies, compared with 50.63% for Bolt. Each used 200 fresh starts in both seats. The fixed Cross tactic came from inspecting the learned actions. Its one-point lead over the network is inconclusive. [Rally](sight/README.md) traded fewer draws for more losses. [Crush](crush/README.md) is a separate response to Factory opponents, scoring 83.5% to Dance's 64.5% in a paired 400-game comparison per policy. These specialist scores refer to different opponents.

To compare the latest Booster in both slots, export its checkpoint as above. Then run the following.

```sh
node season7/audit/roles.js
node season7/audit/role-report.js prepare
node season7/away-run.js role runs/s7/role-in.json
```

The role check holds the initial positions fixed, swaps controller assignments and uses the native observation row and action slot for the Booster. Dance won all 200 starts in each slot in this comparison. The Booster is one opponent. The result does not imply a perfect record in the wider league.

## Stronger controls and the next league

[Atlas](atlas/README.md) compares three larger PPO runs with their untrained pilots. [Sweep](wild/guard/README.md) responds to rotating Skimmer projectiles. [The native checks](fairness/README.md) show how much an opponent's controller matters. Cross won all 40 games against the scripted Spread Shot and 22 of the same 40 against another Cross. We report scripted and camera-controlled results separately.

The second development group uses the same 3,200 games per player as Dance. Kestrel scored 92.00% with 2,776 wins, 88 losses and 336 draws. Dance scored 88.61%. Rook, Sync and Kestrel are close on this panel. Tests against targeted challengers and poor network conditions help distinguish them. The [Pulse checkpoint](../models/pulse.json) in this league uses the recurrent Pulse network on top of Kestrel. The matched architecture comparison uses its original training pilot.

```sh
node season7/cross.js climb season7/recipes/elite.json 63710000 16 1500
node season7/crest.js prepare
node season7/cross.js crest runs/s7/crest-in.json 63710000 16 1500
node season7/nettle/recipe.js
node season7/cross.js thorns runs/s7/thorns-in.json 68400000 12 1500
node season7/crest.js
node season7/away-run.js crest-away runs/s7/crest-away-in.json
node season7/crest.js
```

The away run requires the adjacent simulator and the exported Booster. The primary comparison runs independently. The dashboard includes only completed rows, with selected wins, losses and draws replayed and checked against the recorded health and duration.

### Three specialist comparisons

[Duelist](duelist/README.md) estimates the relative value of seven tactical plans from the first part of a game. Its small pilot converted draws into both wins and losses. [Formation](formation/README.md) improved Factory's score on a small panel. The winning configuration changed the build and retained Citadel's controls. [Sail](typhoon/README.md) adapts Skimmer movement when it sees square minions. The [camera and latency studies](../dashboard/series7.html#validation) show how performance changes under different spawn and connection settings.

```sh
npm run duel -- 63501001 Kestrel standard 0 60 Duelist
npm run duel -- 63501002 Formation arena 0 60 Sail
```

## Development league and timing

The [challengers panel](clash/README.md) compares 19 policies over
the same 4,000 games per entrant. [Aurora and Northstar](north/README.md)
combine Intercept's trained motion forecast with a [delay estimator](drift/README.md).
Reproduce a local match with `npm run duel -- 632000000 Helm standard 0 60 Aurora`. [Tempest](resync/README.md) adds a
Skimmer correction under fixed delay. [Squall](squall/README.md) combines
that response with [Lee](lee/README.md). [Current](current/README.md)
uses mirrored perturbations to train a recurrent controller on top of
Tidal. [Undertow](undertow/README.md) probes movement responses against
the same incumbent.

[Contrast](contrast/README.md) compares five aim choices from the same
game state. [Flux](flux/README.md) compares clipped PPO and recurrent
Double Q learning. [Cloud experiments](cloud/README.md) include a
48-game example that runs locally or on a disposable CPU worker.
The [verification protocol](final/README.md) stays separate from
development and the evolving opponent pool.

[Breakwater](breakwater/README.md) models the paths of opposing Spread Shot fans.
[Flank and Direct](flank/README.md) play Streamliner. [Lookout](lookout/README.md)
estimates a Streamliner's position from visible shots. Try [Beacon and Forecast](beacon/README.md)
in the arena or run a duel from the terminal.

[Flip](adapt/README.md) estimates a changing launch period from the camera.
[Offline throughput](throughput/README.md) measures two optional simulator
optimizations and checks their observations against the original engine.

The [3,980-game rematch](rematch/README.md) pairs the updated Booster PPO
and camera pilots in both slots on the secondary simulator. It reports
scripted class scores, camera opponents and spawn sensitivity separately.

[Intercept](intercept/README.md) predicts a distribution of future movement
from camera history. To compare its learned correction with the original pilot,
run `npm run duel -- 1200802014 SafeStill standard 0 60 Intercept`.

[Contact](contact/README.md) evaluates short changes to Intercept using
paired final scores. [Meridian](meridian/README.md) combines the learned
forecast with adaptive launch timing. [Cohort](cohort/README.md) evolves
48 training lineages against previous rivals and frozen specialists.
Its training data stays separate from the verification study.


## Follow-up studies

- [Flux](flux/README.md) includes published PPO and Double Q weights and all 24,192 paired evaluation records. [The dashboard](http://127.0.0.1:8765/series7.html#memory) filters by simulator, opponent group and baseline.
- [Orbitals](orbitals/README.md) studies how current aim changes an opponent's future movement. [Squint](squint/README.md) learns from delayed cameras. [Response](response/README.md) estimates the value of switching tactics.
- [Pincer](pincer/README.md), [FanSelect](fanselect/README.md) and [Corral](corral/README.md) test Factory, Penta Shot and Overlord alternatives.
- [Breadth](breadth/README.md) audits 36,480 paired games per controller across 48 classes. Six targeted classes accounted for nearly all the improvement from Rook to Kestrel.
- [Bastion](bastion/README.md) handles Factory opponents with a delayed camera. [Venture](venture/README.md) trains movement corrections on terminal duel outcomes. [Paired follow-ups](focus/README.md) cover the larger Squint network, Contact and robust Intercept.
- [Polar](polar/README.md) combines delayed Spread Shot, Factory and Streamliner responses. [Garrison](garrison/README.md) compares trained Factory pilots against one another and the broader field.
