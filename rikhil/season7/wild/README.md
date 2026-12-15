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
