# Typhoon

Can Skimmer survive Sweep's pressure and beat Citadel while keeping
Gale's strong matchup against Kestrel under jitter? This experiment
keeps the same offline level-45 rules. Each policy has a fixed legal
build and sees only its own delivered camera and the public map size.

## Tactics

- The escape planner simulates bends with a pursuer changing direction.
  The additional route planner scores eight initial moves and five
  bends. It projects incoming shots across each path, accounts for
  wall clipping and rewards separation from a rival taking a shortcut.
- The spin model projects the central round under drag, then the
  short-lived opposite pairs it releases on a rotating axis. It scores
  21 nearby headings against the opponent's projected motion, with
  wider tolerances at longer distances. The idealized pattern ignores
  impacts. Reversed spin uses the alternate button. The sibling
  simulator omits this input, so comparisons here use the primary
  simulator only.
- A visible square opponent of radius 28 can switch the controller to
  a separate response. This size is measured in Skimmer's camera.
  The shape can match another class such as Necromancer, so it is only
  a cue. A gap in delivered frame ticks activates the jitter branch.
- Wild still processes every frame. The fixed-build variants can
  preserve Gale on irregular frames outside the square-body matchup.
  Variants changing stats or movement inside Wild cannot claim identical
  Gale behavior.

## Pilot

Every candidate in a comparison faces identical starts in both seats.
A draw earns half a point. On 12 standard games each across Sweep and
Citadel, Gale went 2–10. The spin-focused Spray went 4–8. Neither won
a game against Sweep there. The Safe route planner then went 4–7–1 in
a separate screen. Short-range charges, high-health builds and
following the perimeter all failed to consistently beat Sweep.

The stable evolution pilot held Gale's build and underlying movement
parameters fixed. Each generation ranked nine proposals, retested three
finalists with Gale on independent starts and retained two parents.
Fitness included point score, health and a small draw penalty. The
four-generation pilot played 240 selection games and 36 holdout games.
On nine fresh starts in both seats, Gale and the selected challenger
both went 7–11. The paired score difference was zero with a 95% bootstrap
interval from −16.67 to +22.22 percentage points.

## Reproduction

Run these commands from `rikhil/`. The small screens select candidates.
The stable pilot's initial schedule begins at 891000000 and its holdout
begins at 891050000.

```sh
export S4_MAX_WORKERS=2
node --test test/typhoon.test.js
node season7/typhoon/evaluate.js
node season7/typhoon/evaluate.js typhoon-spiral 890020000 3 Beam,Flash,Spray,Belt,Charge,Spin,Wake Sweep,Citadel standard
node season7/typhoon/evaluate.js typhoon-route 890040000 3 Lane,Safe,Wheel,Bend,Swift,Coast,Calm Sweep,Citadel standard
node season7/typhoon/config.js typhoon-local 891000000 stable pilot
node season7/typhoon/train.js typhoon-local
node season7/typhoon/evaluate.js typhoon-factory 890080000 3 Kite,Safe,Spray,Calm Citadel standard,arena,open,lag,physics
node season7/typhoon/evaluate.js typhoon-choose 890090000 3 Breeze,Sail,Gyre Citadel standard,arena,open,lag,physics
```

## Dedicated-host recipe

Generate the input on the workstation. The JSON embeds every starting
policy and opponent. Only the trainer and that input need packaging.

```sh
node season7/typhoon/config.js typhoon-sweep 892000000 sweep full
node season7/cloud/pack.js cloudtyphoon typhoon/train runs/s7/typhoon-sweep-in.json
```

On the dedicated host run the training entry point.

```sh
S4_MAX_WORKERS=12 S4_DEDICATED=1 node season7/typhoon/train.js typhoon-sweep
```

The full configuration plays at most 38,216 games. Up to 52 generations
screen 28 proposals on eight starts each and recheck six finalists
plus Gale on 20 more starts. The training clock stops between
generations after 3,200 seconds. A further 360 games compare the final
policy with Gale on 30 new starts per opponent across five conditions.
The checkpoint's `usage.jobs` and `usage.ticks` fields give measured
scale. Check `phase` for completion.

The profile argument to `config.js` chooses the training mix. The
`sweep` and `mixed` profiles permit mutation of stats and the underlying
Wild controller. The `stable` and `citadel` profiles preserve Gale's
build and underlying policy. The latter trains only against Citadel.
Use separate run names and distinct seed blocks. Valid starting seeds
are multiples of 100,000 from 891000000 through 895900000 inclusive.
The first 50,000 starts in a block are reserved for training, and the
last 50,000 for comparison. The local stable pilot used 891000000.

Example independent runs for the remaining profiles follow.

```sh
node season7/typhoon/config.js typhoon-citadel 893000000 citadel full
node season7/typhoon/config.js typhoon-mixed 894000000 mixed full
node season7/typhoon/config.js typhoon-stable 895000000 stable full
```

The `best` field is the last recheck winner. It can be weaker than Gale.
For a separate comparison supply the returned checkpoint and select
`Trained`. Change the assessment seed for each comparison.

```sh
S4_MAX_WORKERS=2 node season7/typhoon/evaluate.js typhoon-independent 898000000 12 Trained Sweep,Citadel,Kestrel standard,arena,open,lag,physics runs/s7/typhoon-sweep.json
```

## Sail

[Sail](sail.json) is a separate hand-composed response selected after
the pilot. It runs Gale unchanged until it sees an enemy square body.
In that matchup, it uses the Safe route planner at ordinary sizes,
the Kite pursuit planner on larger maps, and the Spray spin model when
it observes gaps between delivered frame ticks. Irregular timing takes
precedence over map size. On the 30-game Citadel selection screen Sail
went 11–19 against Gale's 7–23.

Freeze this choice before the final schedule. Each policy played five
conditions against three opponents, with six independent starts per
cell in both seats. Seeds 896000000–896000089 were reserved for this
comparison. All 360 games finished without draws.

| Rival | Gale wins and losses | Sail wins and losses |
| --- | ---: | ---: |
| Sweep | 8–52 | 8–52 |
| Citadel | 9–51 | 31–29 |
| Kestrel | 32–28 | 32–28 |
| All | 49–131 | 71–109 |

The gain against Citadel was 36.67 percentage points with a paired 95%
bootstrap interval of 21.67 to 50.00. The improvement was positive in
every tested condition. The estimate does not establish a win rate
above 50% against Citadel. Across the three rivals, Sail gained 12.22
points with an interval of 6.67 to 18.33.

| Citadel condition | Gale wins out of 12 | Sail wins out of 12 |
| --- | ---: | ---: |
| Standard | 2 | 7 |
| Arena | 2 | 7 |
| Open | 1 | 4 |
| Jitter | 1 | 3 |
| Perturbed physics | 3 | 10 |

Both policies won all 12 jitter games against Kestrel. The report
checks equality of every stored game record against Sweep and Kestrel.
Sweep remains a strong counter. This experiment did not produce an
all-format champion.

```sh
S4_MAX_WORKERS=2 node season7/typhoon/evaluate.js typhoon-final 896000000 6 Sail Sweep,Citadel,Kestrel standard,arena,open,lag,physics
node season7/typhoon/report.js
```

The [compact record](outcomes.json) includes the training history, pilot
winner, the final schedule and one outcome per seat. Each task's seed
increments once per start. The two consecutive entries for a start are
seat zero then seat one, with 1 for a win, −1 for a loss and 0 for a draw.
