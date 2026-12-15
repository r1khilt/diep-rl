# Exact continuation for new Atlas PPO runs

Start from `rikhil/` with the same runtime, dependencies, model assets and source
bundle on each machine. Use one writer per name. A partial segment ends only
after a complete update. Never shorten the total learning horizon to pause.
The original `season7/train.js` remains unchanged.

## Shipping a run

Package the ordinary Series 7 training runtime, including the simulation
workers, models and config. Add both files below at their original paths.

- `season7/atlas/resume.js` is the CLI entry.
- `season7/atlas/continue/resume.js` contains the trainer.

Use an immutable bundle digest as `S7_BUNDLE_ID` on every segment. Calculate
it before adding run state. The trainer checks the Node version, platform,
architecture, config SHA-256 including whitespace, resolved roster and recipe,
variant, total horizon, seed, core trainer source hashes and supplied bundle ID.
Without a bundle ID it cannot detect every change to transitive dependencies.
Use trusted local V8 checkpoints only. A gzip checksum detects accidental
corruption. It does not authenticate a file.

The example assumes a newly allocated recipe and seed range. Set the variant
argument only for a bank recipe. Supply the same values after a restart.

```sh
export S7_BUNDLE_ID="$SOURCE_SHA256"
export S4_MAX_WORKERS=2 S7_CHECKPOINT=25 S7_SECONDS=3000
node season7/atlas/resume.js leagueA "$RECIPE" 0
# Transfer only runs/s7/leagueA.state.gz to the same path on the next host.
S7_RESUME=1 node season7/atlas/resume.js leagueA "$RECIPE" 0
# Regenerate the JSON summary and models from state without playing games.
S7_RESUME=1 S7_EXPORT_ONLY=1 node season7/atlas/resume.js leagueA "$RECIPE" 0
```

Use `S7_DIR` to relocate both outputs and the STOP marker. Checkpoints replace
one compressed file via a flushed temporary file and rename. Preserve the
previous remote copy until the replacement transfer is verified. Transfer the
state file after the segment exits or copy a single atomic snapshot. The
ordinary `leagueA.json` contains rounded models for evaluation and can be
regenerated. An interruption between file renames can leave this summary
behind the authoritative state. Never transfer the whole runs directory.

The checkpoint contains full Float32 parameters, both Float64 Adam moments
and step, engine RNG state, opponent difficulty, sampled decision count,
iteration history, timing and usage counters, rounded scheduled archive and
every tenth unrounded policy vector. Frozen snapshots share the config's
pilot and store only the weight vectors. For 1,500 updates at version 2 and
hidden width 32, the frozen pool alone is 150 × 4,023 × 4 = 2,413,800 raw
bytes before compression. The file also includes history and optimizer data.
Logs give actual compressed bytes. The input roster and rollout batches are
excluded. Exact history requires retaining the growing frozen pool.

The first iteration, every 25 updates by default, pause and completion write
state. `S7_STOP_AT` is an absolute iteration. `S7_SECONDS` applies per process
and zero disables the recipe timer. Allow time for a full update, serialization
and transfer before a host deadline. SIGINT and SIGTERM request a boundary
pause. A hard kill can lose updates since the last checkpoint. Remove a STOP
marker before restarting. The schedule uses the original total iterations
throughout. `S7_ITERATIONS` must remain identical if used. A fresh invocation
refuses existing output and resume requires a matching state.

## Evidence and limitations

```sh
node --test test/atlas-resume.test.js
```

The fixture compares 14 uninterrupted updates with 11 plus 3 in separate
processes. It uses 56 games per arm, 2,238 simulated ticks and 448 decisions
per arm. The final state was about 41 KB. It checks exact equality of training
state and rounded outputs except wall times and worker counts, verifies
mismatch rejection and regenerates a missing JSON export. Only this small
offline fixture has been verified. Hardware and simulation code should remain
identical across hosts.

**Atlas 07 cannot resume exactly from its old 1,393-update export.** It lacks
the optimizer, RNG and complete frozen pool. If reusing such weights, create a
new recipe with the exported model as pilot, matching brain layout and stride,
fresh seed allocation, new name and explicit new horizon. Document it as a
warm start with reset Adam, opponent difficulty, RNG, history, schedule and
counters. Run without S7_RESUME. Rounded weights are all that transfers.
