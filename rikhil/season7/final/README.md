# Primary simulator verification

This is an evaluation protocol. It contains no blind results. The coordinator chooses the last two frozen actors, the opponent roster, the sample counts and the first reserved seed before running any scored match. The first player is the candidate. All score differences are candidate minus reference. Selection or tuning after seeing these outcomes would turn this into another development panel.

## Read the scores separately

Every game starts at level 45 with 33 points. Ordinary camera policies play both seats, with matches capped at 1,500 ticks. A knockout wins one point. A timeout or simultaneous knockout earns half a point regardless of remaining HP. The primary competitive comparison gives equal weight to each represented tank class and then equal weight to the pilots within that class. The report also gives each pilot equal weight as a sensitivity check. The three panels have different estimands and never enter a single overall average.

| Panel | Default field | Repeats | Independent starts | Physical games |
|---|---|---:|---:|---:|
| Breadth | 48 classes × two new builds × five conditions | 8 | 3,840 | 15,360 |
| Competitive | 12 strong camera opponents × five conditions | 48 | 2,880 | 11,520 |
| Timing | The same 12 opponents × three paired transports | 32 | 384 | 4,608 |

The default is 7,104 starts and 31,488 games. Quadrupling each count gives 28,416 starts and 125,952 games. Adding or removing rivals changes these totals.

- **Breadth** probes held-out stat allocations. The [catalog](lock.js) uses only named development assets, legal presets, Nettle's field and raid, the Wild openings, the selected players and roster, and any explicitly supplied prior builds. There is no recursive directory search. The generator moves one point between legal stats from a mobility or durability template. It uses a digest ordering to choose the first permitted variant, excluding known class-and-stats pairs. Melee classes and Auto Smasher have separate templates. A class-aware generic pilot handles all 96 entries. Novelty is relative to this catalog. Other unpublished training data can overlap. A template pilot may be weak and a Necromancer may lack squares at spawn.
- **Competitive** tests selected opponents available before the lock. The defaults are Helm, Cover, Duelist and Sparrow for Spread Shot, Formation and Quay Balanced for Factory, Gale and the distinct Rapid opening for Skimmer, Maple and Atlas for Overlord, Snare for Auto Trapper and Orbit for Annihilator. These are competitive representatives. No exhaustive search establishes that they are globally optimal. Inspect the Spread Shot row, individual counters, losses and draws as well as the weighted score. Shared code can make two policies behave similarly.
- **Primary conditions** use the established [duel harness](../../season6/duel.js) on centered starts, arena placement, open spacing, one-tick input and view delay with jitter, and randomized physics. Each opponent and condition gets separate starts. Within one start the two actors face the same opponent and seat assignments.
- **Timing** uses the [packet receiver](../transfer/stress.md) on the primary engine's shape-rich spread layout. Clean submits every tick. Sampled uses a two-tick stride and two ticks of input delay. Burst uses two ticks each way, jitter of ±2 ticks and a target of 20% lost observations in four-frame bursts. The three profiles reuse the same seed and both physical seats. A missed sample sends no new command. These are symmetric impairments. This avoids the transient camera flag in the separate arrival diagnostic. The sibling simulator, native scripted field and direct-input Booster are outside this protocol.

## Uncertainty

The [analysis](report.js) retains every game under its start. It resamples starts within opponent and condition 4,000 times. In the timing panel the two player assignments, both seats and three profiles move together. Intervals are paired percentile intervals. The timing report also estimates each player's change from clean and the difference between those changes.

Five class-weighted score differences have a simultaneous band. Its common half-width is the 95th percentile of the largest absolute centered bootstrap error across breadth, competitive and the three timing profiles. Treat all other breakdowns as descriptive. A positive lower endpoint supports an improvement on that locked comparison. An interval containing zero leaves the direction unresolved. Resampling conditions on fixed policy weights, selected opponents and simulator behavior. A saturated sample can have a zero-width empirical interval. It does not establish zero underlying risk or public-server performance.

## Preparation and preview

Run from `rikhil/`. These commands instantiate no blind games. The test suite simulates only five starts in the 983M smoke range. The preview reads configuration and counts but never constructs a schedule of reserved starts.

```sh
node --test --test-concurrency=1 test/final.test.js
node season7/final/lock.js --check
node season7/final/lock.js --check runs/s7/verification-options.json
```

A preview configuration at four times the default counts could be

```json
{
  "players": {"Tidal":"models/tidal.json","Kestrel":"models/kestrel.json"},
  "repeat": {"breadth":32,"competitive":192,"timing":128},
  "parts": 14
}
```

Use a full `roster` mapping to replace the default roster. Alternatively supply `remove` as an array of default names and `add` as a mapping of new or replacement opponents. Each actor may be a complete JSON policy object or an explicit local path. Extra `prior` entries may be build objects or named development assets in models or season7. The player pair and roster must contain distinct policies. Exploration, direct input and diagnostic collection are excluded. In particular the population study's inputs and outputs do not participate in discovery or inference here.

## Freeze, distribute and verify

Only for an authorized run, the coordinator adds an explicit integer `first` to the options. The entire block must fit inside the reserved range 100,000,000 through 199,999,999. A separate `--smoke` option ignores that field and makes a 144-tick wiring check beginning at 983,000,000. Save the lock and its printed SHA-256 independently. The lock carries both players, all rivals, exclusions, timing settings, assignments and a fingerprint of the source dependencies and compiled simulator. Prepare and package it from the same unchanged checkout.

```sh
node season7/final/lock.js --lock runs/s7/verification-options.json runs/s7/final-in.json
node season7/final/run.js --check runs/s7/final-in.json
```

Use the existing packager with entry `final/run` and just `runs/s7/final-in.json` as its explicit input. The following runner convention uses the pinned digest, a unique output name and one zero-based shard index per job. The CPU count and number of shards are independent. Use every index once. Sharding assigns whole starts by ordinal modulo the number of shards.

```sh
S4_MAX_WORKERS=14 node season7/final/run.js "$NAME" runs/s7/final-in.json "$INDEX" "$LOCK_SHA"
```

Names begin with `final-`. Retain each worker's printed checksum separately from the collected file. Existing outputs are protected. Only job, tick and elapsed counts are printed during simulation. Process all completed shards together, with no extra input or report files in the glob.

```sh
node season7/final/report.js runs/s7/final-in.json "$LOCK_SHA" runs/s7/final-report.json runs/s7/final-piece-*.json
```

On an explicit replay request, run `node season7/final/run.js --audit runs/s7/final-in.json "$PIECE" "$LOCK_SHA"` on the same runtime. This simulates one full group selected by the lock digest and shard index independently of outcomes. Replay matches are diagnostic duplicates and never add evidence.

## Archive contract

Each shard keeps a checksum, lock digest, runtime, usage counts and one compact entry per start. An entry contains the ordinal, seed, rival ID, condition and ordered games. Each game stores profile, player index, seat, result, ticks, timeout indicator and the two final health values in player-first order. Timing games append both ordered channel counters. The report tables use reference W/D/L as rows and candidate W/D/L as columns. The `results` arrays follow lock player order. Times in `shardWallMs` sum elapsed shard times and can overlap.

The reader rejects incomplete or repeated shards, changed rosters, reordered or missing records, contradictory health and result values, impossible timing totals and mismatched runtime versions, platforms or architectures. Checksums detect accidental changes. Anyone able to replace the records and recompute checksums could still fabricate plausible trajectories. Independent retention of the hashes and replay checks strengthen the audit. A spot replay cannot prove every match genuine.
