# Juno

Juno combines [Helios Press](../helios/), the [Rollout](../rollout/) trap response and [Cinder Learn](../cinder/). It keeps a single legal speed-two Spread Shot build. Each component reads the same delivered camera. No layer sees an opponent name, feed label, simulator state or match limit.

The base pilot uses a shared camera encoder. The trap response checks for triangular traps. Balance can replace the ordinary move with Range after observing both the trap and a circular shot at full frame rate. The Late variant waits until tick 600 before closing. Cinder Learn independently adjusts aim after recognizing a Gunner Trapper on a stream with gaps.

## First comparisons

Every comparison plays both seats of each layout. A win is one point and a draw is half a point.

| Five stock Trapper classes, four settings | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Helios Press | 109 | 3 | 8 | 92.08% |
| Juno Traps | 114 | 3 | 3 | 96.25% |
| Juno Aim | 109 | 4 | 7 | 92.50% |
| Juno | 114 | 4 | 2 | 96.67% |

The two-by-two comparison suggests that most of the change on this panel comes from the trap response. Only one of these classes is a Gunner Trapper.

| Five evolving Auto Trappers, five settings | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Helios Press | 123 | 24 | 3 | 90.00% |
| Zenith | 113 | 36 | 1 | 87.33% |
| Juno Track | 113 | 35 | 2 | 87.00% |
| Juno Safe | 129 | 17 | 4 | 91.67% |
| Juno Late | 136 | 10 | 4 | 94.00% |
| Juno | 128 | 20 | 2 | 92.00% |

Juno Late converted 15 of Press's 24 draws to wins and one to a loss. Two Press losses became wins. Two wins became losses and two became draws. Its gain of four percentage points has a 95% bootstrap interval from 1.00 to 7.00 over paired starts and from −0.33 to 9.00 over opponents. Five evolving pilots are too few to establish a general advantage. Juno kept all 123 Press wins as wins or draws.

## Reproduction

From `rikhil/`, use Node 26.5 and the checked-in models. Run these commands to verify the two panels.

```sh
node season7/juno/recipe.js report components heavy
node --test --test-concurrency=1 test/juno.test.js
```

To repeat the simulations in a clean checkout, set `S4_MAX_WORKERS=1` and replace `report` with `run`. Run `node season7/juno/recipe.js cost` to measure CPU costs on shared frames.
