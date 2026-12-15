# Sight

Sight tests predictive firing and situational movement against Spread Shot
opponents. Each policy uses Cross's level 45 build and runs the frozen
Cross controller on every delivered frame. The override requires a visible
body and a recent group of small round projectiles. Triangles, boxes and
large projectiles disable it. This visual rule can also trigger against
other guns with similarly sized shots.

The controller associates rounded projectile positions between frames.
It projects the other player's movement in eight directions and gives
less weight to paths that run into friendly fire. It estimates a future
aim point from those paths, checks whether opposing pellets will cross
the shot line, then rotates for the firing barrel. Positive blocking cost
prefers clear lines. A negative value prefers intercepting opposing shots.

Optional movement planning compares eight initial directions and a
possible turn, including body clearance, the edge of the arena and
incoming trajectories. Only the first move is applied. The endgame
version keeps Cross until it sees opportunities to close. Its inputs
include own health and visible overlaps between friendly shots and the
opponent's body. Overlap is a noisy measure of pressure. The controller
does not receive the opponent's health.

## Reproduce

Run from `rikhil/`. The four opponents are Sparrow from the elite recipe,
Bolt, Dance and Cross. Each condition and opponent receives fresh starts.
Every candidate uses the same starts in both seats, with 1,500 ticks per
match. The reported difference is the score minus Cross, with half a point
per draw and a paired 95% bootstrap interval grouped by start.

```sh
node --test test/sight.test.js
S4_MAX_WORKERS=2 node season7/sight/evaluate.js sight-confirm 396000000 2 Safety,Snap
S4_MAX_WORKERS=2 node season7/sight/evaluate.js sight-close 396010000 2 Surge,Rally,Burst,Final,Shift standard
S4_MAX_WORKERS=2 node season7/sight/evaluate.js sight-final 397000000 2 Rally
```

## Paired results

Rally is a hand-set endgame policy saved in `season7/sight/rally.json`.
It keeps Cross's aim. Starting at tick 950 it can change movement after
two recent visible contacts. From tick 1,175 onward, 46% health alone
can trigger the approach when the opponent and fan are visible.

The final comparison used 40 fresh starts in both seats across standard,
arena, lag, open and physics conditions. Each cell shows wins, losses and
draws from the listed policy's perspective.

| Opponent | Cross | Rally |
| --- | ---: | ---: |
| Sparrow | 4–3–13 | 5–4–11 |
| Bolt | 5–1–14 | 11–5–4 |
| Dance | 10–2–8 | 13–3–4 |
| Cross | 4–4–12 | 5–5–10 |
| All | 23–10–47 | 34–17–29 |

Rally turned 13 Cross draws into wins and seven into losses. Two Cross
wins became draws. Rally scored 60.625% of available points against
58.125% for Cross. The paired 95% interval for the 2.5 percentage point
gain spans −1.875 to +7.5 points. This supports using Rally as a more
decisive league opponent. A points advantage remains uncertain, especially
in standard conditions where Rally went 7–6–3 and Cross went 7–2–7.

On a separate 40-start evaluation, earlier all-game overrides lost more
often than Cross. Safety went 29–14–37 and Snap 29–25–26 against a Cross
baseline of 30–9–41.

## Training

The trainer takes output stem, seed, generations, population size, start
pairs per candidate, tick cap, soft time budget in seconds and search
style. The time check occurs between generations. The `standard` search
varies the prediction, aim, and steering parameters. The `lanes` search
adds path planning. The `finish` search also optimizes when to intervene
and whether to retain Cross's aim.

```sh
S4_MAX_WORKERS=2 node season7/sight/train.js sight-smoke 386020000 2 5 1 260 60
S4_MAX_WORKERS=2 node season7/sight/train.js sight-lane-smoke 386060000 2 5 1 225 40 lanes
S4_MAX_WORKERS=2 node season7/sight/train.js sight-finish-smoke 386090000 1 6 1 1500 60 finish
```

A dedicated host can run a larger experiment with the allocated worker
count. For example, with 16 workers run the commands below.

```sh
S4_MAX_WORKERS=16 S4_DEDICATED=1 node season7/sight/train.js sight-finish 389000000 80 16 8 1500 3000 finish
S4_MAX_WORKERS=16 S4_DEDICATED=1 node season7/sight/evaluate.js sight-review 398000000 12 Rally,Trained standard,arena,lag,open,physics runs/s7/sight-finish.json
```

Each generation selects a shortlist and rechecks it against fresh starts.
Search fitness uses outcomes, time, a small draw penalty and remaining
health. Evaluation uses only outcomes. The checkpoint's `best` field is a
deployable policy from the latest recheck. It can score below Cross. The
evaluator refuses overlap with the training range of a supplied checkpoint.
