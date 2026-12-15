# Offline camera throughput

The simulator sends camera updates to a client whose send method discards the bytes. Bots see a separate observation built from the camera's internal view. In a 7,881-tick CPU sample of five controllers, 65.75% of samples came from the offline server. Camera view updates occupied 8.14% directly, and the two functions named compileUpdate occupied another 7.37%. A small change to outgoing serialization was worth testing before changing worker messages.

The prototype attaches only to the two camera instances of an offline duel, after spawn. No shared source files or server prototypes are modified.

- **Silent** skips serializing the body of creation and update messages. It preserves the server's range query, tracking, visible entity ordering and observation capture. This is the smaller change.
- **Indexed** replaces the view update itself. It retains the native collision query, range tests and swap removal order. Per-camera entity indices replace repeated linear membership scans. It requires the current server's internal entity layout, active ID bound, parent relationships and ordering conventions. Changes to upstream camera code require new equivalence checks.

Both keep input packets, camera movement, frame delivery, transport jitter, health accounting, bot execution and physics intact. They deliberately produce incomplete or absent outbound updates, so use only for offline camera-only simulator jobs with a discarded output stream. The prototype does not support a human client, raw packet recording or controllers that read hidden server state. No production trainer was changed here.

## Measurements

Local Apple M5 Pro, Node 26.5.0. Each row uses four batches of 20 games, 35,733 ticks per arm, capped at 640 ticks per game. Two warmed workers simulate the same jobs concurrently and exchange roles each batch. Reported rates use total ticks divided by total measured time for each arm. The timing excludes startup, roster transfer and verification. The separate runs had different stock rates. Some rounds coincided with a third worker checking traces or tests.

| Mode | Stock ticks/s | Trial ticks/s | Throughput gain | Time saved | Range of batch gains |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silent | 1,356 | 1,556 | 14.7% | 12.8% | 11.9–17.7% |
| Indexed | 1,464 | 1,943 | 32.8% | 24.7% | 20.6–47.1% |

All timed games had equal terminal results, damage, first hits, health and duration. A separate 20-game verification compared each mode with stock at every tick, including the terminal frame. All 11,299 simulated ticks matched. The digest covers delivered camera frames, both action objects, audit state, telemetry and ordered camera entity IDs and hashes. The stock laboratory's terminal records were also checked against the existing Season 6 duel runner. This is evidence for the sampled configurations only. In particular, the timings leave saturated Linux worker throughput unmeasured.

The roster uses Tidal, Quay balanced, Kestrel, Squall and the recurrent Current pilot. Every 20-game block includes all ordered pairs on distinct starts, alternating seats and cycling standard, arena, open, physics, lag and arrival. The schedule compares implementations on identical inputs. It does not estimate bot strength. See [results.json](results.json) for model hashes, raw paired batch timings and trace digests.

## Reproduce

Run from `rikhil/` with Node 26.5.0 and the simulator dependencies installed.

```sh
node --test --test-concurrency=1 test/throughput.test.js
node season7/throughput/profile.js
node season7/throughput/verify.js 20 900
node season7/throughput/benchmark.js silent 20 640 4
node season7/throughput/benchmark.js indexed 20 640 4
node season7/throughput/report.js
```

The benchmark accepts mode, games per round, tick limit and an even number of rounds. Each standalone benchmark uses two workers regardless of the project worker pool. The verification accepts games and tick limit. Both accept an optional initial output name beginning with `throughput-` for the existing worker launcher. The static JSON imports include all five policies when the cloud packer builds the dependency list. The coordinator controls the launcher allowlist. A future integration could call `attach(sim, 'silent')` or `attach(sim, 'indexed')` from `view.js` immediately after creating the offline duel, keeping stock mode available for regression checks.
