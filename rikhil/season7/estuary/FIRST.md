# Estuary opening league

This study uses only local simulations with public camera inputs. The initial players are Haven2, Rapid5, Sundial, School, Stout, Swift, Six and seven training actors from the epoch-three cohort bank. Line numbers are one-based positions in the bank reconstructed by trainingLines. The experiments use no match outcomes from other studies.

The first panel plays every unordered pair of 14 pilots across six modes, with both physical seats at the same start. A win scores one, a draw half and a loss zero. The solver centers the score at half and fills the reverse matchup with its negative. Self-play entries have the symmetric value zero by construction. Each nontrivial matchup has only 12 games. A uniform rival average in initial.json includes the neutral self-play cell.

In 1,092 games and 696,934 ticks, Sundial alone supported the empirical equilibrium. Its uniform score including self-play was 71.13%. Solving with a compulsory 28% uniform component on both sides assigned 74% to Sundial and 2% to each other pilot. The small sample warrants new starts before deployment. This panel took 274.950 worker seconds.

The response screen takes six pilots ranked by constrained equilibrium mass with mean score breaking ties, two additional strong replies to that distribution and two outside opponents. Seven new builds join the four reference players and Stout. These include slower and more durable Spread Shot variants, two mobile configurations, a shorter movement correction warmup, and two Factory stat reallocations. Their archived camera networks remain active through the ordinary registry. No stats change within a match.

The next bounded round comprises 1,440 screen games, then 3,456 training games. Two prototypes and two challengers advance to join the references and Stout. The second solver reserves 65% of the adversary distribution for a fixed prior divided equally between the four references as a group and twelve training specialists as a group. The residual mass can concentrate on any response. Entropic mirror steps solve this rectangular game and report both sides of the optimality gap. Compare that strategy with unrestricted maximin, a uniform mixture and the best single pilot under the fixed prior on new starts and disjoint rivals.

## Reproduce from rikhil

The first command regenerates first.json. The test uses this packet. The response command also writes initial.json and starts both larger rounds. All stages use one worker.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 season7/estuary/run.js
node --single-threaded-gc --v8-pool-size=1 --test test/estuary.test.js
node --single-threaded-gc --v8-pool-size=1 season7/estuary/response.js
```
