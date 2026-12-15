# Clipper throughput experiment

The target is the encoded result of Polar match, including exact terminal HP in seat order. It does not include training traces, damage attribution or trajectories. The existing duel worker already skips structured cloning. Replacing the pinned engine or altering camera visibility would change the experiment.

## Shared trajectories

Within a single seed, mode, seat, opponent and limit, group fixed builds by exact tank and stat equality. Only deterministic camera policies with private state and read-only observations are eligible. Keep the native duel worker, option generation and receiver. Start with one leader and independent controllers for the other candidates. Give each its own receiver where applicable. Compare every delivered command with the leader, including null, both mouse coordinates, both buttons and both movement axes. Reject upgrades. Use exact equality including signed zero. Never compare rounded outputs.

At first mismatch, retire that candidate from this trajectory and evaluate it from tick zero using the reference match. Never forward its action to the leader's simulation. A candidate that stays identical until termination has sent the same inputs every tick. By induction the engine and opponent have identical histories and its encoded result can be copied. No simulator state snapshot or cross-job cache is required. This saves engine work and opponent inference only for complete matches. Late divergence can be slower than independent evaluation.

## Validation plan

Use seeds 2000000000 through 2000999999 only. Compare both seats under all 14 Polar modes, including loss and variable physics. Use strict deep equality and compare serialized bytes with native independent matches. Cover early divergence, late divergence, different builds and timeout. Use distinct real Spread Shot variants and report the proportion completing without divergence. Warm both paths, alternate order within paired blocks, record wall and process CPU, count physical simulations separately from logical results and disclose regressions. Do not promote on a duplicate-only speedup.

For a family of Rudder variants above a single shared pilot, instantiate the inner pilot once. Each wrapper reads its response through a per-delivery memo, scoped to this trajectory. Verify that every wrapper calls the pilot exactly once with the same frame identity on every delivered sample. A dropped sample calls none of the wrappers. The wrapper state remains independent. This optimization requires wrappers that only read their pilot's response and never update it. Verify constructor precedence and limit the optimized path to explicitly supported recipes. Other deterministic camera variants can still use independent actors.

## Measured results

From rikhil/ run

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/clipper.test.js
node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/clipper/bench.js > season7/clipper/times.json
```

The first six warmup tasks are excluded. The remaining 84 tasks cover each delivery profile, opponent and seat with one seed per profile and opponent. Each evaluates four Spread Shot policies using Haven2, two different Rudder spacing settings and a disabled Rudder. Execution order rotates per task. Arrays in times.json give milliseconds for native evaluation, shared pilot and independent pilots respectively. Both optimized paths matched all 336 reference scores exactly under deep equality and JSON serialization. Timings precede the addition of explicit native build validation at batch startup. All six tests passed with that check.

| Opponent | Native seconds | Shared pilot seconds | Independent pilots seconds | Physical matches per optimized path |
| --- | ---: | ---: | ---: | ---: |
| Triplet | 21.54 | 17.61 | 18.58 | 90 |
| Twin | 22.78 | 5.50 | 8.97 | 28 |
| Spread Shot | 55.12 | 14.31 | 25.03 | 28 |
| Total | 99.43 | 37.42 | 52.58 | 146 |

Shared pilot throughput rose from 3.38 to 8.98 logical matches per second. CPU time dropped from 98.70 to 37.10 seconds. Only Triplet caused divergence, with 62 reruns and four slower tasks. This mix favors targeted specialists that often leave the pilot untouched. It offers no evidence of faster physics or a gain for unrelated models. The encoded path also omits unused damage tracking on ordinary duels, whose separate contribution was not isolated.

Call batch(spec,task) with the same inputs as Polar match and omit the player ID. Read results by player ID. Set the third argument to false to disable pilot sharing. Only use deterministic read-only camera actors without training hooks. Avoid batching when most policies diverge. The fast path explicitly supports shared Rudder wrappers and must be rechecked if factory precedence or wrapper semantics change.
