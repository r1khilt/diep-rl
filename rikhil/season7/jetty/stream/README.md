# Streamliner pursuit experiments

The controller uses only Squall's delivered frames. A cluster of small round objects on two frames can trigger an estimate of the source beyond the camera. A conflicting enemy shape or size disables pursuit. This visual cue can confuse a partial view of a Spread Shot volley with a Streamliner. The experiments measure performance against two Streamliner pilots only.

Five development screens tried pursuit, changing sideways direction, retreat, recoil and horizontal spacing. Each compared candidates against Squall on the same starts, in both seats, against Wild and Flank. Both have the same Streamliner build. All duels used the arena layout, combined delay, jitter and burst loss, and a 1,500 tick limit. A win earns one point and a draw earns half.

The first screen favored Hug, which scored 3 wins, 8 losses and 1 draw. Its next 24 games yielded 1 win and 23 losses, exactly matching Squall. In the fifth screen Pin used recoil at long range and chased with a narrow horizontal offset. It scored 4 wins, 15 losses and 1 draw against Squall's 3 wins and 17 losses. A sixth run repeated only Pin and Squall on 12 fresh starts.

| Repeat | Wins | Losses | Draws | Score |
|---|---:|---:|---:|---:|
| Squall | 4 | 44 | 0 | 8.33% |
| Pin | 5 | 42 | 1 | 11.46% |

The estimated gain was 3.13 percentage points. The paired 95% bootstrap interval ranged from −4.17 to +10.42 points, keeping both seats and both opponents together by start. Wild alone yielded the same two wins for each bot, with one extra draw for Pin. Evidence for a reliable gain remains weak. Leave this experimental option disabled by default.

## Reproduction

From `rikhil/`, print the six commands below, run the printed commands, then check the recorded counts. The commands reproduce 740 games and write local outputs in `runs/s7/`.

```sh
node season7/jetty/stream/results.js commands
```

Verify all six local runs with `node season7/jetty/stream/results.js`. Each entry in `results.json` gives the initial seed, the count of consecutive starts and each candidate's two win/loss/draw records. The first record covers both opponents and the second covers Wild alone. The settings for each named candidate are in `screen.js`.
