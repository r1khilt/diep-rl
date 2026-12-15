# Rematch

**Squall, Tidal and SafeStill returned identical outcomes and game lengths throughout this benchmark.** Each won 128 of 128 against the local PPO Booster, scored 99.61% against native scripted classes and scored 89.58% against four camera rivals. The same-build controller substitution lowered their score by 25 points. The PPO result alone does little to distinguish these pilots.

The five comparisons contain 3,980 games. They share starts within panels and reuse the native camera schedule for the spawn sensitivity. The 3,980 outcomes do not represent independent evidence. We report each comparison separately. The role probes, limited command replay and initial smoke checks are excluded from this count.

## Latest local Booster PPO

[All 640 games](booster.json) used 64 fresh starts per contender, each in both native slots. A row counts the named camera actor's wins and losses. There were no draws. The intervals use 64 paired start scores per actor. A repeated win from the other seat shares the same initial placement.

| Camera entrant | Slot zero | Slot one | Combined | Score | Conservative 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Squall | 64–0 | 64–0 | 128–0 | 100% | 94.40–100% |
| Tidal | 64–0 | 64–0 | 128–0 | 100% | 94.40–100% |
| SafeStill | 64–0 | 64–0 | 128–0 | 100% | 94.40–100% |
| Quay Balanced | 63–1 | 64–0 | 127–1 | 99.22% | 91.91–100% |
| Direct | 52–12 | 55–9 | 107–21 | 83.59% | 68.76–93.46% |

Squall, Tidal and SafeStill matched on duration as well as result in every game. Direct's score in slot one exceeded its slot-zero score by 4.69 points [−9.38, 18.75]. Quay's single loss was in slot zero. The upper confidence bound for Quay rounds to 100%. These data do not show a clear seat advantage.

The [role trace](roles.json) covers two additional starts for each of the five entrants in both roles. All 20 instrumented 48-tick traces matched their uninstrumented replays. Each slot submitted 480 decisions and received 920 per-tick applications across those games, accounting for the initial queue delay.

## Native scripted opponents

The [scripted panel](script.json) gave each entrant 236 games in slot zero. All 59 legal scripted loadouts across 32 classes received four separate starts. We matched positions, equipment, aim noise, style and dodge settings across the entrants. The table reports pooled game counts and a score that weights the 32 classes equally.

| Camera entrant | Wins | Losses | Draws | Class score | 95% bootstrap interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Squall, Tidal and SafeStill, each | 235 | 1 | 0 | 99.61% | 98.83–100% |
| Direct | 201 | 6 | 29 | 91.60% | 89.26–93.95% |
| Quay Balanced | 213 | 21 | 2 | 86.33% | 83.01–89.65% |

Mega Trapper caused the sole loss for each of the three leading entrants. Direct drew 29 times. Quay lost ten of twelve against Landmine, Auto Smasher and Spike together. Those three classes have one build each, so the class average gives them more weight than the pooled counts do.

Every scripted rival issued movement input. The native maximum-skill setting still varies the dodge flag, which was enabled on 160 of 236 setups. The [activity probe](../fairness/native.js) attributed some damage to a script's own projectiles in 22 of the 236 games against Squall. Native transient camera flags can affect automatic drones at spawn. This panel measures the native scripts as configured, including weak openings for classes that depend on acquiring a swarm.

## Same build, different controller

The [substitution check](switch.json) evaluates slot zero against the normal full-strength Spread Shot script, then runs the same assignment with Cross supplying the opponent's commands. The native script still runs before substitution. Player loadouts, initial positions, arena, aim-noise parameter, dodge flag and controller style match at every start. Once the controls differ, trajectories and later draws can change. These games are in one seat to isolate the substitution.

| Entrant | Against script, W–L–D | Against Cross, W–L–D | Change in points, 95% interval |
| --- | ---: | ---: | ---: |
| Squall, Tidal and SafeStill, each | 24–0–0 | 18–6–0 | −25.00 [−41.67, −8.33] |
| Direct | 21–1–2 | 19–5–0 | −12.50 [−33.33, 6.25] |
| Quay Balanced | 22–2–0 | 16–8–0 | −25.00 [−45.83, −4.17] |

## Four camera-controlled opponents

The [native camera panel](camera.json) paired each contender with four rivals on 24 new starts, playing both slots. Each rival has equal weight. This is a fixed four-rival challenge and excludes mirror games among the five entrants.

| Entrant | Cross | Maple | Orbit | Gale | Total W–L–D | Score, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Squall, Tidal and SafeStill, each | 82.29% | 87.50% | 96.88% | 91.67% | 167–15–10 | 89.58% [85.42, 93.23] |
| Direct | 68.75% | 91.67% | 68.75% | 46.88% | 131–58–3 | 69.01% [59.38, 77.86] |
| Quay Balanced | 68.75% | 45.83% | 73.96% | 39.58% | 108–81–3 | 57.03% [48.70, 64.58] |

Direct finished 20.57 points below Squall [−30.47, −11.20]. Quay finished 32.55 points below [−42.19, −23.18]. Direct's best opponent here was Maple, with 44 wins out of 48, while Gale beat Direct in 25 of 48 games. These opponent-specific results help explain why performance against a single PPO model can be misleading.

### Spawn sensitivity and duplicate results

The [settled replay](settled.json) changed one setup detail. It cleared both cameras' temporary deletion flags at spawn to avoid automatic drones losing their team label. It replayed all 960 original camera assignments on the same positions.

| Entrant | Settled W–L–D | Settled score | Change from native in points, 95% interval |
| --- | ---: | ---: | ---: |
| Squall, Tidal and SafeStill, each | 164–15–13 | 88.80% | −0.78 [−2.86, 1.30] |
| Direct | 120–68–4 | 63.54% | −5.47 [−9.38, −1.30] |
| Quay Balanced | 107–82–3 | 56.51% | −0.52 [−7.29, 6.77] |

Direct's score against Maple fell from 91.67% to 69.79% when the starting flags were cleared. This accounts for its entire decline. Treat this matchup as sensitive to initialization.

Across all five panels the three tied entrants matched on all 796 assignments per entrant, including duration. In a [command replay](equivalence.json) of 24 native games, shadow copies of Tidal and SafeStill received each of Squall's 7,714 delivered observations. Both matched every movement, aim and firing command. SafeStill's [extra correction](../breakwater/index.js) returns the base action when its observation tracker flags lag. The native two-tick cadence is a different setting from full-rate primary tests. There is no evidence here of an advantage from the extra layers.

## What the simulator sees

The five camera entrants are [Squall](../../models/squall.json), [Tidal](../../models/tidal.json), [Direct](../flank/direct.json), [SafeStill](../breakwater/safe-still.json) and [Quay Balanced](../quay/balanced.json). The evaluator fixes the equipment before each game. Each player observes its own camera and public map size. Booster alone receives its native PPO features, including visible velocity and health, tank class and time remaining. Its deterministic action is the highest-scoring option for each of movement, aim and fire. The two interfaces provide different information.

The [checkpoint check](checkpoint.py) reads the local training archive without executing a serialized object. It compares the export to each of the 30 actor tensors in that archive, totaling 963,619 little-endian float32 values, and checks the update, step count, input version, frame interval, build and class mask. [This run](checkpoint.json) used update 4,882 after 199,966,720 steps. This is a local snapshot of one PPO model. The result files contain no external model or simulator source.

The [native evaluator](../away.js) compiles the adjacent simulator in memory. All games are level 45, with normal gameplay physics and a maximum of 2,250 ticks. Commands are submitted every two ticks and enter native queues with a two-tick delay. Both roles use their actual equipment. Unsupported alternate-button commands cause the rematch to fail. The [role probe](roles.js) checks both queue schedules on fresh starts and compares full short traces with and without logging.

Different classes can consume different numbers of random draws during initialization. The [paired setup](../fairness/round.js) isolates the draws for each slot. This changes the mapping from a numeric seed to a starting position compared with the stock adapter. The sibling's spawning algorithm remains intact. We require the same arena size and two exact starting positions for every use of a start, even when swapping roles. Later actions and random draws can diverge. Every main panel retains the original camera flags. The settled replay is the only intervention that clears the temporary deletion flag on both cameras.

## Scores and uncertainty

Each win earns one point, a draw half a point and a loss zero. Scores are measured from the named camera entrant's perspective. Timeouts never award a win for higher remaining health. Reported ranges condition on these fixed pilots, this simulator and the specified opponent mix.

* [Paired intervals](../stats.js) use 4,000 bootstrap samples of whole starts. Both seats and all encounters sharing that start stay together. Subtracting scores within start preserves the matching for comparisons between players, seats, controllers and spawn settings.
* The native script schedule gives every class equal weight and every build within a class equal weight. Four distinct starts belong to each build, with the same starts reused across entrants. We resample starts within each fixed class and build. Sparse cells and saturated scores can make these intervals too narrow. Pooled W–L–D counts weight the classes with two builds more heavily.
* A perfect sweep forces a bootstrap interval to zero width. For the PPO panel we give a separate conservative 95% interval by inverting the two Chernoff bounds for independent scores in [0,1], averaged across seats for each start. The [implementation](stats.js) solves n times binary relative entropy equal to log(40) on each side of the observed mean. This interval assumes independent, representative start draws and stays informative at 0% or 100%.
* Duplicate checks require equality of ordered results and, for the stricter measure, durations and timeout indicators. These comparisons are descriptive and do not prove identical internal policies. The analyses make no adjustment for multiple comparisons.

## Reproduction

Use `rikhil/` as the working directory after the normal [setup](../../README.md#setup). Regeneration needs the adjacent simulator and the local checkpoint export described in [the audit](../audit/README.md). Keep these inputs local. The checked-in results and unit tests can be inspected without running the sibling simulator. No Python package is needed for the comparison of archived actor bytes.

```sh
export S4_MAX_WORKERS=3
python3 -B season7/rematch/checkpoint.py > season7/rematch/checkpoint.json
node season7/rematch/roles.js > season7/rematch/roles.json
for kind in booster script switch camera settled
do
  node season7/rematch/run.js "$kind"
  node season7/rematch/report.js "$kind" > "season7/rematch/$kind.json"
done
node season7/rematch/equivalence.js > season7/rematch/equivalence.json
node --test --test-concurrency=1 test/rematch.test.js
```

The [schedule](plan.js) uses distinct start blocks for each primary comparison. The settled replay deliberately reuses camera starts. The queue probe and [optional smoke test](quick.js) have separate seeds. The optional smoke test prints preliminary checks and contributes no scores.

Within each entrant's record, each pair is [result, duration in ticks]. A result is +1, 0 or −1. The Booster order is start, then entrant slot. The scripted order is class, ordinary then fast build where available, then start. The substitution order is original script then Cross, each in start order. Camera matches iterate over Cross, Maple, Orbit and Gale, then start and entrant slot. The model hashes identify the camera JSON used in each run.

### Additional entrants

Add a named camera policy to the entrants in [weights.js](weights.js). Pick a distinct name and keep old model files fixed. The optional third and fourth command-line arguments to the runner select a comma-separated subset and a new local label. A [merge](combine.js) verifies both input schedules, matching starts and model hashes. For a new entrant named Example, run the following after generating the original local records.

```sh
for kind in booster script switch camera settled
do
  node season7/rematch/run.js "$kind" Example additional
  node season7/rematch/combine.js "$kind" additional extended
  node season7/rematch/report.js "$kind" extended > "runs/s7/rematch-$kind-summary.json"
done
```

This comparison reuses disclosed starts. If an entrant was tuned against these results, use a new disjoint schedule for an independent test.

The standard offline test replays the aggregate counts and confidence intervals from compact rows. A separate publication check rejects model tensors, raw frames, actions, source, starting positions and other raw trace fields in these result files. Only the ignored local runs directory contains the expanded evaluator records.
