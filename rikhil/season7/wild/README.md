# Wild

Which classes can challenge Kestrel without using another Spread Shot?
Wild searches all 47 other legal classes in seven independent families.
These are offline level-45 duels. The build validator enforces the
33-point limit, per-class caps and upgrade paths. Every policy fixes
its class and build before the first frame.

The pilot tracks motion by matching rounded camera observations. It
projects threats into nine possible movement paths and times staggered
shots using public class definitions. A wide-view pilot can try to keep
the opponent visible while staying above or below its opponent's usual
view. Other variants use lateral pursuit, guided formations, friendly
traps as cover or close-range commitment. No policy receives the seed,
enemy class, opponent health, game mode or server state.

## Shards

Each worker runs an independent population. Shard IDs modulo seven choose
the family. Higher IDs change the training starts and rotate the initial
population. IDs 0–195 each have 100,000 reserved seeds.

| ID | Family | Initial classes |
| ---: | --- | --- |
| 0 | Horizon | Ranger, Stalker, Assassin, Sniper, Hunter, Predator, Streamliner |
| 1 | Payload | Rocketeer, Skimmer, Annihilator, Hybrid, Destroyer |
| 2 | Lattice | Mega Trapper, Gunner Trapper, Auto Trapper, Tri-Trapper, Trapper, Overtrapper |
| 3 | Current | Battleship, Overseer, Manager, Overlord, Necromancer, Factory |
| 4 | Chase | Booster, Fighter, Tri-Angle, Auto Smasher, Spike, Smasher, Landmine |
| 5 | Focus | Penta Shot, Sprayer, Auto Gunner, Gunner, Triplet, Machine Gun, Twin |
| 6 | Wheel | Octo Tank, Quad Tank, Triple Shot, Flank Guard, Twin Flank, Triple Twin, Auto 5, Auto 3, Tank |

Every generation compares all proposals against the same opponents on
the same starts in both seats. Slots favor Kestrel while drawing other
strong opponents. The shortlist reserves one place for class diversity
when possible. Independent rechecks use fresh starts and include open
arenas and jitter. Search fitness blends total points and direct Kestrel
points with smaller terms for remaining health and speed of resolution.
Mutation can transfer stat points between legal slots. Training uses
these offline rewards only after a game ends.

The merge pools the best recorded proposal for each class on each shard.
It deduplicates identical policies and compares them all on new Kestrel
starts. The shortlist faces a second, disjoint ten-pilot panel. The
winner is frozen before final testing. The broad score weights opponents
equally, with extra direct Kestrel games reported separately. Opponents
are Kestrel, Cross, Rook, Sparrow, Dance, Snare, Citadel, Snow, Oracle
and Bolt. Several are close relatives. The final comparison includes
Kestrel and Cross as controls. Intervals resample starts in pairs within
mode. Single-start strata cannot estimate uncertainty reliably.

## Reproduce locally

From `rikhil/` run the smoke test.

```sh
node --test test/wild.test.js
export S4_MAX_WORKERS=2
node season7/wild/train.js wild7-smoke-22 22 smoke
node season7/wild/merge.js wild7-smoketest wild7-smoke 22 smoke 2
node season7/wild/replay.js wild7-smokereplay wild7-smoke 22
```

The abbreviated smoke configuration exercises the pipeline and may
produce an empty loss bank. The pilot below uses complete rechecks.

```sh
export S4_MAX_WORKERS=2
node season7/wild/scout.js
node season7/wild/probe.js
node season7/wild/probe.js wild-payload 810020000 4 54,55,43 0,2
node season7/wild/probe.js wild-bulk 810030000 14 43,54,14 2
node season7/wild/train.js wild7-local-14 14 pilot
node season7/wild/train.js wild7-local-15 15 pilot
node season7/wild/merge.js wild7-pilot wild7-local 14,15 pilot 1
node season7/wild/replay.js wild7-replayed wild7-local 14,15
node season7/wild/ablate.js
```

## Seed reservations

- Initial probes and tests use 810000000–810999999.
- Training shard `i` begins at `811000000 + 100000*i`. Each shard has
  100,000 reserved starts. The local pilot used shards 14 and 15. The
  smoke test used 22. Other machines should use different IDs when
  independent evidence is required.
- Merge run `j` reserves 10,000 selection starts from
  `831000000 + 10000*j` and 10,000 holdout starts from
  `836000000 + 10000*j`. Valid run IDs are 0–99. Local pilot and smoke
  use 1 and 2. The first full wave uses 0. IDs above 2 are available for independent merges.
- Gale's five-condition ablation uses 835000000–835000029.
  The separate jitter confirmation uses 835100000–835100023 against
  Kestrel, 835100100–835100107 against Cross and 835100200–835100207
  against Sparrow. These are reserved evaluation starts.
- The optional Skimmer defense uses 837000000–839999999.
- Replays use the original loss seeds and are never fresh evidence.

## Local results

The generic class survey had 94 losses at one start per class in both
seats. Small screens were noisy. Streamliner's 7 wins in 8 games became
9 in 28 on a different schedule. Two pilot shards played 672 training
games. Their merge played 416 more games and selected [Gale](gale.json),
a Skimmer with stats 4/7/7/7/6/2/0/0 in server order. This is a
matchup specialist. The 60-game equal-opponent holdout gave Gale 45.0%,
Kestrel 70.83% and Cross 62.5%. The merge's direct 18-game Kestrel
subset went 8–10 for Gale. Its confidence interval is unstable because
several modes had very few starts.

Gale targets a gap of 760 and a vertical separation of 615 in normalized
screen units. It changes strafe direction every 37 ticks, gives incoming
projectiles a high dodge cost and aims with almost no velocity lead.
The slow carrier releases pairs of rounds on a rotating axis. A player
evading each one can give up contact while still taking chip damage.

On a separate 30-start comparison against Kestrel, each build played
both seats. All three policies had Gale's exact class and stats. The
radial version disabled the vertical positioning and strafe rule.
The generic pilot used ordinary tracking and the class-aware camera.

| Mode | Gale | Radial | Generic pilot |
| --- | ---: | ---: | ---: |
| Standard | 5–7–0 | 5–7–0 | 1–11–0 |
| Arena | 3–9–0 | 4–7–1 | 0–12–0 |
| Open | 7–4–1 | 4–8–0 | 0–12–0 |
| Jitter | 12–0–0 | 12–0–0 | 0–12–0 |
| Perturbed physics | 6–6–0 | 5–6–1 | 0–12–0 |
| All | 33–26–1 | 30–28–2 | 1–59–0 |

Gale's 55.83% points had a paired 95% bootstrap interval of 46.67% to
65.00%. The gain over the generic pilot was 54.17 percentage points
[45.00, 63.33]. The gain over radial steering was only 4.17 points
[−7.50, 17.50]. Vertical positioning alone does not explain the win rate.

A fresh jitter-only check with `node season7/wild/verify.js` yielded
47 wins in 48 games against Kestrel, 16 in 16 against Cross and 9 in
16 against Sparrow. The direct jitter result against Kestrel was 97.92%
with a 95% resampled interval of 93.75% to 100%. These tests do not
establish a general advantage outside this simulator or delay profile.

## Multi-machine recipe

Package `wild/train,wild/merge,wild/replay` with the normal simulator
bundle and these additional JSON inputs.

```sh
node season7/cloud/pack.js cloudwild wild/train,wild/merge,wild/replay \
  models/kestrel.json models/oracle.json season7/vtrace/cross.json \
  season7/crush/local.json season7/recipes/elite.json \
  season7/exploiters/snare.json season7/citadel/local.json
```

On seven independent hosts use one shard ID per host, 0 through 6.
Use 7 through 13 for another replica of each family. A 12-core
dedicated host running shard 5 uses this command.

```sh
S4_MAX_WORKERS=12 S4_DEDICATED=1 node season7/wild/train.js wild7-fleet-5 5 full
```

| Scale | Generations | Population | Starts | Finalists | Recheck starts | Maximum games per shard | Soft seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Smoke | 1 | 5 | 1 | 2 | 1 | 14 | 90 |
| Pilot | 4 | 10 | 3 | 3 | 4 | 336 | 300 |
| Full | 45 | 32 | 10 | 6 | 24 | 41,760 | 3,000 |
| Large | 90 | 48 | 16 | 8 | 36 | 190,080 | 3,550 |

The full seven-shard schedule has a ceiling of 292,320 search games.
The large seven-shard ceiling is 1,330,560. These are planned maxima.
Use each output's `usage.jobs` and `usage.ticks` for measured scale.
Checkpoints are written after each generation. The time budget and
`runs/s7/STOP` are checked between generations. An interrupted file
can participate in a merge if a generation completed. The merge records
which shards are incomplete.

Collect every shard's output under the exact corresponding
`runs/s7/wild7-fleet-<id>.json` filename. Add all these JSONs as
explicit inputs when making the merge and replay bundle. With one
replica per family on a dedicated 12-core host, run the following.

```sh
export S4_MAX_WORKERS=12 S4_DEDICATED=1
node season7/wild/merge.js wild7-summary wild7-fleet 0,1,2,3,4,5,6 full 0
node season7/wild/replay.js wild7-regression wild7-fleet 0,1,2,3,4,5,6
```

The merge file's `best` is the selected challenger. The full merge
screens 30 starts against Kestrel per distinct proposal and selects
eight finalists using ten starts against each of ten opponents. It
then evaluates each of three policies on 32 fresh starts per opponent,
plus another 64 against Kestrel. Every start is played in both seats.
The large merge uses 60 screening starts, 12 finalists, 16 selection
starts and 64 final starts per opponent plus 128 against Kestrel.

Each shard also saves up to 24 Kestrel losses, balancing classes and
conditions and preferring opponents that rarely won their batch.
Replay checks the original result and tick count, then runs the other
seat. An optional fourth argument after the ID list supplies a revised
defender JSON for regression testing. The pilot reproduced 48 original
losses exactly across 41 distinct policy/start pairs. The biased bank
is useful for catching regressions and cannot estimate a win rate.

## Counterplay

The [Guard experiment](guard/README.md) tests an optional Kestrel
response to Skimmer. [Compact paired outcomes](outcomes.json) include
the pilot holdout, Gale ablation, independent jitter follow-up and two
fresh Guard tests. Each start is a triple of seed, condition and enemy.
The outcome arrays use two consecutive values per start, seat zero
first. Values are 1 for a win, 0 for a draw and −1 for a loss.
After the pilot and Guard tests, run `node season7/wild/report.js` to
check the schedules and rebuild these records.

## First full wave

All seven families reached 45 generations on their first shards. The
292,320 training games produced 43 distinct class leaders. The
[reusable archive](first-wave.json) retains each one, along with the
two-seat results from the 6,484-game selection and testing run. Skimmer
won 169, lost 22 and drew 1 against Kestrel on 96 fresh starts, an
88.28% score. On the equal-opponent ten-rival comparison Skimmer scored
58.83% versus Kestrel's 73.59%, a paired difference of −14.77 points
[−20.94, −8.44]. Skimmer is useful as a counter. It did not earn the
generalist role.

Generate the seven full shards and run the full merge at index 0 as
above. Then run `node season7/wild/wave.js` to export the first wave
from the recorded run. The checker pins the weights and verifies every
test schedule, class build, score and paired difference. A rerun on
different hardware may find different weights. Index 0 is now used.

## Continue a saved population

The merge accepts either the main results file or a `-partial.json`
checkpoint. An ordinary file takes precedence. The loader verifies the
class family, legal builds, generation count, exact number of games and
the next unused layout. It labels incomplete sources in the merged
archive. Combining the summaries of a prefix and its continuation would
double count games. Count only the most advanced validated file for
each shard.

Each new generation checkpoint includes the seed and draw count of the
mutation stream. A continuation with the same code and runtime restores
that stream. For an older checkpoint that omitted this state, the trainer
preserves the population, leaders, loss bank, layout cursor and counters
but starts a new deterministic mutation stream. The `forkAt` field records
the number of inherited generations. The new search can differ from an
uninterrupted one. The `parent` field records the previous packet hash and
its usage, which are already included in the new totals.

Run from `rikhil/`. Keep the prefix in a separate file before continuing.

```sh
export S4_MAX_WORKERS=2
S7_WILD_ROUNDS=2 node season7/wild/train.js wild7-demo-16 16 pilot
cp runs/s7/wild7-demo-16.json runs/s7/wild7-demo-16-prefix.json
node season7/wild/train.js wild7-demo-16 16 pilot runs/s7/wild7-demo-16-prefix.json
```

To continue one or more large fleet checkpoints with the original
job names, run `node season7/wild/resume-pack.js 121 12 13` and
`python3 -B season7/cloud/launch.py plan121.json --check`. Choose a
fresh numeric package ID and the actual shard numbers. These commands
check the partial files and prepare a plan locally. The cloud launcher
also requires release of the previous reservations.

The [Sextile](../sextile/README.md) response search uses the same worker
entry with a separate argument. Run `node season7/wild/response-pack.js 101`
to prepare its fourteen independent searches. The returned packet is
checked and split by `node season7/wild/responses.js unpack main`.

## Recover interrupted continuations

A continuation can itself be interrupted. The [transfer tool](../cloud/recover.py) preserves an earlier partial result and saves a different recovered result under a filename containing the first 16 digits of its SHA-256 digest. The [loader](checkpoint.js) checks that digest, the parent hash, the full history prefix, cumulative work and the random stream for each continuation. A broken lineage or conflicting history stops packaging. An incomplete search can resume from the longest validated continuation. A complete result takes precedence. The dashboard counts each shard once.

For example, one interrupted large search returned 78 generations after starting from 68. This retained 21,120 additional games, for 164,736 games and 119,166,834 ticks through generation 78. To prepare the remaining generations for that shard once the previous cloud reservation has cleared, choose a fresh plan number and run

```sh
node season7/wild/resume-pack.js 188 12
python3 -B season7/cloud/launch.py plan188.json --check
node --test test/wild.test.js
```

This needs your locally retrieved outputs. Machine records, long-run checkpoints and credentials stay out of Git.
