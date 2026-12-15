# Kestrel recovery study

The original sibling evaluation in `kestrel-away` contained 2,827 wins, two losses and three timeouts in 2,832 Kestrel games. [exceptions.json](exceptions.json) preserves the five scripted non-wins. [rocketeer.json](rocketeer.json) preserves the original 96 Rocketeer starts as seed, fast-build flag, arena side, result and duration. They allow reproduction without the ignored run directory.

## What the camera saw

[drill.js](drill.js) pairs the camera input with a native snapshot at the same tick. It logs public red objects, grid location, aim, movement, health, time since the last visible opposing body and offline relative position. The snapshot is read only after the game for analysis. The policy receives the normal public camera, map side and own build. The sibling simulator, action queue, physics and scripted opponents remain unchanged.

| Rival | Build | Seed | Frames with a visible body | Kestrel result | Ticks |
| --- | --- | ---: | ---: | --- | ---: |
| Tri-Trapper | Default | 76070003 | 0 / 1,125 | Draw | 2,250 |
| Rocketeer | Default | 76110010 | 136 / 136 | Loss | 272 |
| Annihilator | Default | 76098016 | 3 / 549 | Loss | 1,098 |
| Overtrapper | Fast | 76067026 | 0 / 1,125 | Draw | 2,250 |
| Destroyer | Fast | 76021037 | 4 / 1,125 | Draw | 2,250 |

The original search followed round objects up to radius 27. Triangular traps and the Annihilator's radius-33 rounds were absent from that calculation. The perimeter patrol could keep the players circling in the same direction without ever crossing sight lines. Annihilator came into view six ticks before Kestrel died. A large incoming round was already near Kestrel by then. Against Rocketeer, Kestrel repeatedly reversed along a short path while the rival stayed visible. Its health dropped to 35% by tick 140.

## Intervention

Attach [local.json](local.json) as a top-level `recovery` key on Kestrel. The base controller continues to receive every new frame. Recovery suppresses duplicate frames and uses elapsed ticks relative to the first observation.

- Retain the last body location. Match incoming large rounds and traps in grid coordinates. Estimate the source by extending a trajectory backwards. Prefer a recent inferred location when the body has been missing for at least 195 ticks. With no hints, wait 580 ticks.
- When there is no recent location, switch between vertical strips and diagonal crossings. The public viewport is wider than it is tall. A vertical pass checks more new area per tick. Hand movement back immediately on a sighting. A radius-8 pellet leaves the existing offscreen search in control.
- With a visible target and both a recent radius-18 round and a radius-8 pellet, wait for low health and elapsed time before changing direction. Pick a tangent toward the interior and maintain it for 54 ticks between reversals. Estimate the body velocity for the next barrel. The final variant requires at most 43% health and at least 118 ticks of play.

## Development checks

An initial eight-class scan used 80 starts per ordinary and fast build. It produced 1,270 wins, nine losses and one draw. Replaying the ten exceptions alongside the original five informed selection. The first recovery settings resolved all five historical cases, plus the Mega Trapper timeout and one Destroyer loss from the scan. Several short losses, including three against Hybrid lasting 14–16 ticks, preceded any search intervention.

A separate first comparison used 64 starts per build. Both policies finished 1,018 / 5 / 1 in 1,024 games. Recovery took 174,030 ticks compared with Kestrel's 191,864. A Tri-Trapper draw and Rocketeer loss became wins. Two Rocketeer wins became a loss and a draw. This panel informed further development.

Seven follow-up variants replayed 273 Rocketeer games longer than 80 ticks from those earlier runs. Two tied at 271 wins. The selected variant changed seven results or durations, versus 24 for the other. It corrected two losses and introduced one. These selected observations do not estimate the true benefit.

## Fresh comparison

On 96 fresh starts for each build of the eight classes, the selected settings underperformed. Neither this variant nor the earlier recovery warrants automatic promotion. All five historical examples became wins in 346, 274, 490, 1,188 and 844 ticks respectively. Those five outcomes are in-sample.

| Rival | Kestrel W / L / D | Recovery W / L / D |
| --- | ---: | ---: |
| Rocketeer | 190 / 1 / 1 | 189 / 2 / 1 |
| Annihilator | 192 / 0 / 0 | 192 / 0 / 0 |
| Destroyer | 191 / 1 / 0 | 190 / 2 / 0 |
| Hybrid | 190 / 2 / 0 | 189 / 3 / 0 |
| Tri-Trapper | 189 / 1 / 2 | 190 / 2 / 0 |
| Overtrapper | 191 / 1 / 0 | 191 / 1 / 0 |
| Gunner Trapper | 192 / 0 / 0 | 192 / 0 / 0 |
| Mega Trapper | 189 / 3 / 0 | 189 / 3 / 0 |
| Total | 1,524 / 9 / 3 | 1,522 / 13 / 1 |

The two Tri-Trapper draws became wins. Four previously won games became losses. Reducing total ticks from 298,596 to 266,124 did not compensate for those losses.

## Reproduce

Run from `rikhil` alongside the existing sibling simulator checkout. The default panel uses scripted opponents with native two-tick sampling, two-tick delay, default spawn behavior, a 2,250-tick cap and the usual agent seat. Fresh starts are disjoint between stages.

```sh
export S4_MAX_WORKERS=2
node --test test/recovery.test.js
node season7/recovery/drill.js
node season7/recovery/recipe.js recovery7-base-in mine 790000000 80
node season7/away-run.js recovery7-base runs/s7/recovery7-base-in.json
node season7/recovery/replay.js recovery7-screen screen
node season7/recovery/compare.js runs/s7/recovery7-screen.json Reset
node season7/recovery/recipe.js recovery7-check-in reset 791000000 64
node season7/away-run.js recovery7-check runs/s7/recovery7-check-in.json
node season7/recovery/compare.js runs/s7/recovery7-check.json
node season7/recovery/replay.js recovery7-orbit orbit season7/recovery/rocketeer.json runs/s7/recovery7-base.json runs/s7/recovery7-check.json
node season7/recovery/compare.js runs/s7/recovery7-orbit.json Thin
node season7/recovery/recipe.js recovery7-confirm-in check 792000000 96
node season7/away-run.js recovery7-confirm runs/s7/recovery7-confirm-in.json
node season7/recovery/compare.js runs/s7/recovery7-confirm.json
node season7/recovery/drill.js season7/recovery/exceptions.json Kestrel runs/s7/recovery7-confirm-in.json 180 recovery7-revised Recovery
```

The larger recipe schedules 37,760 games. It compares both players over 320 starts for each of 59 class and build combinations across 32 classes.

```sh
node season7/recovery/recipe.js recovery7-cloud-in full 800000000 320
node season7/away-run.js recovery7-cloud runs/s7/recovery7-cloud-in.json
node season7/recovery/compare.js runs/s7/recovery7-cloud.json
```

## Late search and trap trails

The next screen took the 63 games longer than 1,400 ticks from the historical run and the three earlier local panels. [long.json](long.json) preserves the historical subset. This selected panel included 55 wins and eight draws. Four late patrols started after 1,400 or 1,600 ticks out of contact and never intervened in combat.

| Variant | Wins / losses / draws | Improved outcomes | Worse outcomes |
| --- | --- | ---: | ---: |
| Crossing | 54 / 0 / 9 | 4 | 5 |
| Upper | 53 / 1 / 9 | 4 | 6 |
| Lower | 54 / 0 / 9 | 5 | 6 |
| Across | 49 / 0 / 14 | 2 | 8 |

Each changed enough earlier wins to offset the timeouts it resolved. The separate [TrailOnly](traps.json) setting removes blind patrols and the combat override. It follows only a recent observed radius-12 triangle after 450 ticks without a sighting.

```sh
node season7/recovery/replay.js recovery7-late late season7/recovery/long.json runs/s7/recovery7-base.json runs/s7/recovery7-check.json runs/s7/recovery7-confirm.json
node season7/recovery/recipe.js recovery7-trail-in trail 793000000 100
S4_MAX_WORKERS=2 node season7/away-run.js recovery7-trail runs/s7/recovery7-trail-in.json
node season7/recovery/compare.js runs/s7/recovery7-trail.json TrailOnly
```

The independent TrailOnly panel used 100 starts per build of five classes. Kestrel finished 994 / 4 / 2. TrailOnly finished 991 / 4 / 5. All 400 Rocketeer and Annihilator controls retained both duration and result. The only outcome changes were three Overtrapper wins that became draws (793067029, 793066032, 793067038). The fresh Overtrapper timeout persisted. Keep this alternative disabled.

## Recommendation

Retain Kestrel unchanged. Following a visible trap can lead back along an old path. Blindly changing direction can also move away from a rival just outside the viewport. A next experiment could estimate the probable location from the age and motion of several observations and score the risk of leaving the current path. Keep the fresh comparison separate from the development exceptions.
