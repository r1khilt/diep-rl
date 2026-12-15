# Guard

[Sweep](sweep.json) adds one optional `guard` field to Kestrel.
Guard first runs the unmodified pilot on the current delivered frame.
Only a visible large round of radius 24 with two small rounds of radius
9 on opposite sides can activate this specialist. It follows the large
round across successive frames and remembers the angle of the most
recent pair. Other classes can share individual shapes, so this visual
test uses their arrangement.

The defense forecasts the short sprays from the rotating axis, applies
more weight to avoiding the large round than the peripheral pellets,
and closes on the Skimmer. When the opponent disappears it uses recent
locations and incoming large rounds as directional hints. It uses
[Phase's timing estimator](../../phase/README.md) to compensate for
irregular delays. There is no opponent type, enemy health or simulator
state input. The tests cover unchanged Kestrel inputs on sample starts
for every other legal class. This cannot rule out a misleading future
combination of shapes.

## Why the range matters

On four diagnostic jitter starts in both seats, Kestrel saw at least
six small rounds on 5,856 of 6,021 camera ticks. Gale was over 500
normalized pixels away for 4,220 of 4,262 ticks when visible, averaging
807 pixels. Sweep reduced that average to 514 and spent 827 of 1,390
visible ticks beyond 500. These are pooled observations from different
match lengths. They describe the behavior of the complete tactic.
They do not isolate the effect of estimating the rotating axis.

## Fresh tests

After screening on separate starts, freeze Sweep. All tests run at
level 45 with 1,500 ticks per game and identical starts for each
defender. The five modes are standard, arena, open, lag and physics.
Each cell has six starts with both seats. Entries are wins, losses and
draws from the defender's perspective.

| Skimmer | Kestrel | Sweep |
| --- | ---: | ---: |
| Gale | 28–32–0 | 58–1–1 |
| Wild opening 0 | 57–3–0 | 58–2–0 |
| Wild opening 2 | 23–36–1 | 57–3–0 |
| All | 108–71–1 | 173–6–1 |

Sweep scored 96.39% versus 60.28% for Kestrel. The improvement was
36.11 percentage points with a paired 95% bootstrap interval of 28.06
to 43.89 points. Mean Sweep duration was 7.22 seconds.

A second independent test against Gale under jitter produced Kestrel
1–47–0 and Sweep 38–10–0. The gain was 77.08 points with a paired 95%
interval of 64.58 to 87.50. These are simulator results against three
related Skimmer opponents.

## Reproduce

Run from `rikhil/`. Screening starts begin at 837000000 and 837100000.
The profile uses 837600000–837600003. The five-mode holdout uses
838000000–838000089 and the independent jitter test uses
839000000–839000023. Reserve those ranges for these tests.

```sh
node --test --test-concurrency=1 test/wild.test.js test/guard.test.js
export S4_MAX_WORKERS=2
node season7/wild/guard/compare.js
node season7/wild/guard/compare.js wild7-guard-select 837100000 4 Close,Sweep,Hub,Plain,Cautious lag,standard,arena,open,physics Gale
node season7/wild/guard/compare.js wild7-guard-final 838000000 6 Sweep standard,arena,open,lag,physics Gale,Default,Fast
node season7/wild/guard/compare.js wild7-guard-jitter 839000000 24 Sweep lag Gale
node season7/wild/guard/profile.js
```
