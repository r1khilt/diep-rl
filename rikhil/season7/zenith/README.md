# Zenith

The bot plays a single Spread Shot build throughout a duel. Its controller combines Aster's motion forecast with physical map boundaries, Helios's early warning for mirror matches, a decision tree for the execution delay and a response to visible traps. The speed-two build uses Quasar Press against fast mirrors. The speed-five build uses Selene and Bearing. These components were trained separately.

Play a full-rate [speed-two mirror](http://127.0.0.1:8090/play/zenith/) or try [Zenith Five](http://127.0.0.1:8090/play/zenithfive/) with delayed bot observations. Run `npm run arena` in `rikhil/` to start a local arena.

## Where it helps

Each opponent and each setting receive equal weight within a panel. The bot plays both seats of each layout. Scores include half a point for each draw.

| Primary simulator | Games per bot | Strand | Helios Press | Zenith | Zenith Five |
| --- | ---: | ---: | ---: | ---: | ---: |
| 12 selected opponents, four settings | 192 | 54.43% | 64.32% | 65.36% | 64.84% |
| 48 evolved pilots, arena and clean | 384 | 87.37% | 90.36% | 89.45% | 88.28% |
| 48 evolved pilots, two one-sided delays and shared jitter | 576 | 57.12% | 71.27% | 69.88% | 68.23% |

All changed full-rate outcomes between Zenith and Helios Press came from the five Auto Trappers. Press won 36 and drew four. Zenith won 29 and drew eleven. The next tests isolate the trap response on fresh starts against these same pilots.

| Camera schedule | Games per bot | No trap override | Track | Range | Close | Slip |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Two full-rate settings | 60 | 89.17% | 82.50% | 95.83% | 96.67% | 88.33% |
| Three settings with symmetric impairments | 90 | 92.22% | 91.67% | 91.11% | 89.44% | 82.78% |
| Two settings restricting only the bot | 60 | 86.67% | 87.50% | 95.83% | 95.00% | 96.67% |

The action is fixed within each arm. These tests motivate a timing-aware selector. The opponent name and feed label are unavailable during play.

## Runtime

The arena and duel CLI share one camera encoder across the aim corrections and only update each recurrent model when a correction requests it. Queued frames preceding a training reset can be discarded. The maximum backlog was 32 observations. Over 84 recorded streams and 24,801 delivered frames, each of Zenith, Zenith Five and Zenith Monte chose identical commands through the reference and shared implementations. Median CPU times over six passes fell from 239 to 206, 247 to 212 and 230 to 204 microseconds per frame respectively on this Mac. Absolute timings vary by host and opponents.

From `rikhil/` use the commands below to verify the archived games, replay one game and rebuild the timing comparison.

```sh
node season7/zenith/recipe.js report probe newlines branches leading automatic reactions timing
node --test --test-concurrency=1 test/zenith.test.js
npm run duel -- 2008000000 Strand arena 0 60 Zenith
node --single-threaded --single-threaded-gc season7/zenith/benchmark.js
```

Reproduce the full schedules in a clean checkout with `S4_MAX_WORKERS=1 node season7/zenith/recipe.js run probe newlines branches leading automatic reactions timing`. The study runner uses the original, unshared reference implementation.
