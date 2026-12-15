# Phase

Phase wraps a full-reload Spread Shot policy. The default in
[phase.json](phase.json) uses the frozen Cross build and movement. Its
only intervention is a change of aim against a visible Spread Shot fan
when the delivered camera ticks show irregular gaps. It never receives
a mode, seed, server tick, opponent name or private opponent statistics.

## Timing

A radius-14 friendly center pellet marks the beginning of a fan. The
angle between two fresh radius-10 wings identifies one of five staggered
groups. Each sighting updates scores for 66 possible combinations of
period, phase and release times. The estimates decay to let the tracking
recover from early errors.

The controller also compares the observed firing axis with the previous
eight aim commands. When multiple recent commands match, they split one
vote for the corresponding elapsed times. Under jitter, the mean delay
adjusts both the predicted group and the lead. A tie near the center
favors the center over the last wing pair.

On a four-start diagnostic against Sparrow, Cross's visible central
pellet deviated from the opponent's current direction by an average of
57.6° under jitter. Phase reduced this to 13.9°. It sacrificed some
alignment of the outermost pair (8.1° to 21.0°). On standard timing both
controllers averaged 4.3° on the central pellet. This diagnostic ignores
unobserved shots and measures direction at launch, not hit rate.

The visual filter requires a close pair of widely separated small enemy
rounds near the enemy body and a recent larger round. Tests checked exact
Cross inputs for sample starts against the other 47 legal tank classes.
There is no guarantee that every possible snapshot is unambiguous.

## Primary simulator

Each candidate plays both seats on the same starts, with 1,500 ticks per
game. Draws earn half a point. Intervals resample paired starts within
each condition. Read all records as wins, losses and draws.

The initial unrestricted [Lock](lock.json) improved the jitter panel
from 51–23–22 for Cross to 78–12–6 over 48 fresh starts. The paired
improvement was 19.79 percentage points, with a 95% bootstrap interval
of 11.46 to 28.65. Stable controls were a different story.

| Condition | Cross | Lock |
| --- | ---: | ---: |
| Jitter | 51–23–22 | 78–12–6 |
| Perturbed physics | 13–1–26 | 9–4–27 |
| Two-tick arrival approximation | 25–14–1 | 20–20–0 |

Across the last two rows Lock lost 11.25 percentage points, with a 95%
interval of −20.00 to −3.13. This is why Phase requires jitter. In the
normal fixed-cadence modes it returns the wrapped action unchanged.

### Fresh verification of the jitter-only version

A second 48-start jitter schedule, disjoint from selection, favored the
saved Phase over Cross by 19.79 percentage points (paired 95% interval
10.42 to 28.65). Cross scored 66.67% and Phase scored 86.46%.

| Opponent | Cross | Phase |
| --- | ---: | ---: |
| Sparrow | 9–9–6 | 16–7–1 |
| Cross | 7–7–10 | 19–4–1 |
| Bolt | 21–3–0 | 24–0–0 |
| Dance | 19–5–0 | 23–1–0 |
| All | 56–24–16 | 82–12–2 |

## Native two-tick comparison

The separate [native benchmark](away.js) installs a camera pilot on each
side of the sibling evaluator. Both use its native scripted action queue,
a two-tick delay and a two-tick decision interval. Neither receives the
other player's true state. The harness checks both builds, decision
counts and starting locations in each role. The independent 16-game
check produced Cross 9–6–1 and unrestricted Lock 10–5–1, an inconclusive
6.25 percentage point gain with a 95% interval from −12.5 to +25.0.
The arrival approximation remains separate.

## Reproduction

From `rikhil/`, run the following commands.

```sh
node --test test/phase.test.js
node season7/phase/diagnose.js lag,standard Cross,Phase
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-timing 940050000 2 Lock,Strong lag,physics,arrival
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-fresh 941000000 12 Lock lag
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-stable 942000000 5 Lock physics,arrival
node season7/phase/away.js phase7-native 943000000 2 Lock
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-verify 944000000 12 Phase lag
```

## Normal timing and draw reduction

These optional candidates share Phase's jitter behavior. None is enabled
in the default Phase. The normal timing experiments address a different
problem. Long-range players often survive at opposite edges of the
arena. The diagnostic in `positions.js` prints sampled paths, visible
ticks, near-wall time, and health for four starts per opponent. The
policies never see the other player's health.

- `press.js` steers across the observed path of a retreating opponent.
  The initial Guard approach lost about 70 more health than its opponent
  on average in one eight-game screen. All eight games still drew.
- `curve.js` updates a linear predictor when a previous estimate of the
  opponent's future position can be checked against the current camera.
  It also tests alternating a lateral offset by group. A fixed version,
  Zig, went 5–1–14 on 20 further games, tying Cross exactly in aggregate.
- `screen.js` evaluates eight directions and staying still. It tracks
  both players' projectiles. A predicted collision with a friendly
  projectile discounts a threat so the controller can approach under
  cover. Recent pellet overlaps with the opposing tank can trigger more
  aggressive pursuit. Taking damage temporarily reduces pressure. Rush
  went 4–1–19 versus 2–2–20 for Cross on a 24-game screening set.

The search uses common starts for all proposals, independently rechecks
the shortlist with Cross in both seats and saves its latest winner.
Ranking combines points, a penalty for draws and a term for health
difference. Evaluation uses wins, losses and draws only. Rook is Cross
with the Factory override, so their movement and aim are normally
identical against Spread Shot. Each opponent has its own distinct starts.

```sh
node season7/phase/positions.js
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-press 945010000 2 Guard,Follow,Edge,Hook,Trail,Zone standard Cross,Sparrow 1000
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-swerve 945040000 5 Swerve,Zig,Trap standard Cross,Sparrow 1500
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-rush 945060000 4 Rush,Stake,Screen standard Cross,Sparrow,Rook 1500
S4_MAX_WORKERS=2 node season7/phase/search.js phase7-local 946000000 5 8 2 130
```

The search arguments are output stem, initial seed, generations,
population, starts per proposal and a soft wall-clock limit in seconds.
The soft limit is checked between generations. The last argument to the
evaluator can be a search output file or a frozen policy. Use `Trained`
as the corresponding candidate name.

### Five-generation search

The local run played 280 training games (364,598 ticks). The final
[Cover](cover.json) checkpoint retained the same aiming policy as Cross
on normal timing. It adjusted the turn interval and the weight on the
underlying pilot's movement. The training run allowed a boost after
visible contacts, but the selected checkpoint set its magnitude to zero.

On 30 fresh standard starts in both seats, Cover's advantage was
inconclusive. Losses decreased. The number of draws increased.

| Opponent | Cross | Cover | Rush |
| --- | ---: | ---: | ---: |
| Cross | 3–3–14 | 5–1–14 | 2–2–16 |
| Sparrow | 5–0–15 | 6–1–13 | 7–1–12 |
| Rook | 3–3–14 | 0–0–20 | 3–1–16 |
| All | 11–6–43 | 11–2–47 | 12–4–44 |

The paired differences relative to Cross were +3.33 percentage points
for Cover (95% interval −1.67 to +9.17) and +2.50 points for Rush
(−3.33 to +8.33). The run does not establish a normal-timing upgrade.

```sh
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-cover 948000000 10 Trained,Rush standard Cross,Sparrow,Rook 1500 season7/phase/cover.json
```

The [compact outcomes](outcomes.json) store each row in mode, opponent,
start and seat order. Seeds increase by one per seat pair. A win is 1,
a loss −1 and a draw 0. The report checks seat, seed and opponent
alignment before rebuilding the paired intervals from raw game records.

### Conditional finish

Ghost and Cusp keep Cover until the opponent is near a wall and a
minimum time has elapsed. A separate late trigger can also open the
approach in the center. Both still check the player's own health.
Ghost can intervene from tick 975 near a wall, or tick 1,200 anywhere,
with at least 46% health. Cusp uses ticks 1,090 and 1,190 with a 31%
threshold. Each went 4–0–4 in an eight-game selection screen.

```sh
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-late 948010000 2 Cover,Charge,Wedge,Cusp,Pierce,Ghost,Vice standard Cross,Sparrow 1500
S4_MAX_WORKERS=2 node season7/phase/evaluate.js phase7-final 948020000 12 Ghost,Cusp standard Cross,Sparrow,Rook 1500
node season7/phase/report.js
```

On 36 fresh starts in both seats, both finalists reduced draws largely
by accepting extra losses.

| Policy | Wins | Losses | Draws | Points | Difference from Cross in percentage points (95% interval) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cross | 7 | 3 | 62 | 52.78% | Reference |
| Ghost | 19 | 22 | 31 | 47.92% | −4.86 [−13.89, +4.17] |
| Cusp | 16 | 31 | 25 | 39.58% | −13.19 [−22.92, −2.78] |

Neither approach merits enabling on normal timing. The recommendation
remains the saved jitter-only Phase.
