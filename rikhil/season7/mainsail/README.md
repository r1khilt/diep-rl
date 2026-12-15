# Mainsail

Can a mirror specialist reduce losses by controlling which wing faces the
opponent while keeping Equinox's forward bearing, movement and fire schedule?

## Camera-only control

[The adapter](index.js) waits for evidence of an opposing Spread Shot fan
and an estimate of the player's own cadence from delivered camera frames.
Skipped observations disable the phase monitor. Neither opponent identity
nor simulator state enters the decision. The camera supplies rounded grid
positions and visible objects. A fresh instance must be created for each
seat and episode.

A wing pair leaves at two symmetric angles relative to the commanded
bearing. For a pair at ±θ, pointing at φ+θ and φ−θ both put one wing on
φ in nominal geometry. The second wing and direction of recoil differ.
Mainsail recovers the forward bearing nearest the visible opposing body
and tests which side to favor. It abstains if the apparent forward ray is
more than 0.36 radians from that body. Brake chooses based on the lateral
component of the last camera displacement. Resist uses the lateral
component of the current Equinox movement command. Both leave all central
shots untouched. Camera timing, scatter and the simulator's command
processing can change the executed bearing.

The [online experiment](residual.js) also tests a 12-feature recursive
least squares fit. At each eligible release it saves the nominal forward
ray and estimates a crossing tick from distance, motion and drag. It
updates only when a continuously observed opposing body reaches that
tick. The signed miss is measured against the original ray. Losing sight
or skipping an image clears pending examples. The learner resets each
game. This gives motion feedback, without labels for damage or contacts.
Reverse applies the correction with the wrong sign as a control.

## Development

* [256 games](screen.json) compared eight strategies over the same 32
  games each against Equinox at 1,000 ticks. Brake scored 57.81% with
  six losses. Equinox scored 50% with six losses.
* [288 build games](stats.json) tested 11 other legal stat allocations
  plus the baseline. Each played 24 games at 1,200 ticks. None beat
  Equinox. Each used its actual 33-point build throughout while keeping
  Equinox's nominal planning constants. That mismatch can disadvantage
  changed builds. All further policies retain the original build.
* [320 games](retest.json) compared five controllers on 64 new games
  apiece at 1,500 ticks. Resist scored 54.69% with 20 losses, Brake
  scored 51.56% with 22 and Equinox scored 50% with 21. Resist's
  paired change in percentage points was +4.69 (−5.47 to +14.84).
* [240 games](online.json) compared six controllers on 40 fresh games
  apiece at 1,200 ticks. The standard online correction had four wins
  and ten losses. Reverse had 12 wins and 13 losses. Equinox had seven
  wins and seven losses. The fixed Brake policy won nine and lost seven.
  Neither learned option advanced.

The four online arms consumed 46,336 observed crossing labels. Each fit
was discarded at episode end. Neither screening games nor training labels
enter the following comparison.

## Fresh mirror comparison

Keep Equinox. On the [750-game panel](confirm.json) Brake increased the
overall score and reduced losses, but both differences remain uncertain.
Neither fixed policy established a reliable improvement against Equinox
itself. Each entry played 250 games, using five new starts per opponent
and condition and both seats. Scores count a draw as half. We resampled
complete starts within opponent and condition 4,000 times.

| Controller | W / D / L | Score | Score change in points (95% interval) | Loss rate change in points (95% interval) |
| --- | ---: | ---: | ---: | ---: |
| Equinox | 113 / 59 / 78 | 57.0% | Reference | Reference |
| Brake | 122 / 54 / 74 | 59.6% | +2.6 (−1.6 to +7.2) | −1.6 (−7.2 to +4.0) |
| Resist | 108 / 61 / 81 | 55.4% | −1.6 (−5.2 to +2.4) | +1.2 (−4.0 to +6.4) |

| Opponent | Equinox | Brake | Resist |
| --- | ---: | ---: | ---: |
| Equinox | 50% | 47% | 51% |
| Solstice | 38% | 49% | 42% |
| SextantGRU | 100% | 100% | 100% |
| Orbitals | 52% | 56% | 51% |
| Intercept | 45% | 46% | 33% |

SextantGRU was the frozen model in models/sextantgru.json. It contributed
50 easy wins to every arm. Rival policies share components, and only
Equinox appeared during selection. Both candidates changed commands in all
200 full-rate games each. In all 50 lag games they returned the original
commands. The gain does not demonstrate delayed-camera improvement.
All five experiments cost 1,854 games and 1,750,091 ticks.

## Reproduce from rikhil/

```sh
export S4_MAX_WORKERS=1
node season7/mainsail/run.js
node season7/mainsail/stats.js
node season7/mainsail/retest.js
node season7/mainsail/online.js
node season7/mainsail/confirm.js
node season7/mainsail/report.js screen stats retest online confirm
node --test test/mainsail.test.js
```

The simulation scripts write runs/s7/mainsail-*.json. The report uses the
published records next to the scripts. For a dedicated allocation, set
S4_MAX_WORKERS to the assigned worker count. The separate
`node season7/mainsail/confirm.js large` panel uses 64 fresh starts
per opponent and mode, both seats and three actors, or 9,600 games.
Use `pilot(screen.Brake)` or `pilot(screen.Resist)` from run.js and
the standalone adapter from games.js. To integrate externally, strip
the mainsail key before creating Equinox, then pass the original weights,
map side and that pilot to createMainsail. No global dispatch changes
are required for these experiments.
