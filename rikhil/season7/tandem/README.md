# Tandem

Can a policy learn when to replace a strong pilot from the first few seconds of a Spread Shot mirror? Tandem makes one irreversible decision from a short sequence of delivered camera frames. Its first small training run did **not** improve on Windrose.

## What it sees

A fan detector, a recent target and a firing command must all be present after at least 72 observed ticks. The network sees up to eight observations, each with a 40-value summary and up to 16 tracked objects described by 16 values each. It gets motion, health changes, prior commands, the timing of observed frames and the public arena side. It receives no class, controller identity, seed, opponent health, match outcome or future frame. The action is one of eleven choices.

* Keep the running Windrose policy.
* Switch to one of seven frozen specialists. Each starts with the most recent 96 or fewer frames of the pilot's observation history.
* Keep Windrose running and apply one of three movement corrections.

The two attention heads share a trainable projection of object features. A null entry lets the network ignore every object, and padding stays masked. The model adds the attention output to the observation embedding, runs a residual MLP and adds a 32-unit GRU's state. Only the final real observation contributes to the loss. Each controller averages two independent fits. A draw receives half a point when comparing policies.

## What it learns

This is a full-information contextual bandit. For each eligible start and seat the simulator runs all eleven alternatives. The collector requires identical input sequences and decision ticks up to the choice. When there is no decision it stores just the pilot game. Once the intervention begins, the opponent continues reacting normally.

The three estimators share the same trajectories, architecture, initial weights, optimizer, epochs and minibatch order. With signed return `r` and predicted value `q`, **Raw** minimizes squared error on each return. **Paired** minimizes squared error on `(q[i] − q[0]) − (r[i] − r[0])` for the ten alternatives. **Centered** subtracts the mean error within each opening. The latter two are invariant to a common shift in the predicted values. Margin requires a predicted gain exceeding 0.12 signed return units to leave the pilot. Conservative subtracts 0.8 times the between-fit standard deviation before applying a 0.05 threshold.

## Pilot results

The [checkpoint](pilot-both.json) came from 2,816 games and 1,697,519 ticks. Of the 256 decisions, 229 had alternatives with different outcomes. On the [development comparison](http://127.0.0.1:8765/studies.html?study=tandemdev), 128 fresh starts with both seats required 2,816 more games and 1,766,477 ticks. The same four opponents and eight settings appear in both sets. Each game had a 1,000-tick limit. The policy reads the prefix before choosing which measured continuation to score. The [tests](../../test/tandem.test.js) also simulate choices directly through the deployed actor with normal camera updates.

| Choice rule | Wins | Losses | Draws | Score | Change from pilot in points, paired 95% interval |
|---|---:|---:|---:|---:|---:|
| Windrose | 89 | 55 | 112 | 56.64% | Reference |
| Always switch to Plain | 79 | 69 | 108 | 51.95% | −4.69 [−7.03, −2.34] |
| Always move Outside | 74 | 104 | 78 | 44.14% | −12.50 [−16.60, −8.40] |
| Raw | 87 | 62 | 107 | 54.88% | −1.76 [−3.32, −0.39] |
| Centered | 85 | 62 | 109 | 54.49% | −2.15 [−3.71, −0.59] |
| Paired | 87 | 62 | 107 | 54.88% | −1.76 [−3.91, +0.39] |
| Margin | 88 | 58 | 110 | 55.86% | −0.78 [−2.54, +0.78] |
| Conservative | 87 | 59 | 110 | 55.47% | −1.17 [−2.93, +0.59] |

Intervals resample paired starts within each fixed opponent and setting 4,000 times. Paired chose to replace the pilot in 100 of 256 games. Choosing the best recorded outcome after the game would score 200.5 out of 256, or 78.32%. This hindsight bound uses information unavailable to the bot. It overstates what a policy can infer from a visible opening.

The [timing run](pilot-cost.json) replayed 5,406 common frames for five rounds. Median CPU cost was 207.32 microseconds per frame for the pilot and 219.59 for Paired. Its one-time choice, including network initialization, used 435.28 microseconds of CPU on average in the median round. Wall time at the 99th percentile was 658.42 microseconds for the choice. CPU load and hardware affect these numbers. Across 90 saved histories the maximum PyTorch to JavaScript prediction discrepancy was below 0.00000024.

## Reproduce

Run from `rikhil/`. No provider access is needed. The [viewer](http://127.0.0.1:8765/studies.html?study=tandemdev) exports the original, interleaved layout seeds.

```sh
node season7/tandem/archive.js verify pilot
node season7/tandem/evaluate.js report dev
node --test --test-concurrency=1 test/tandem.test.js
```

To train from scratch, start in a clean results directory with NumPy and PyTorch installed. The raw training histories stay in `runs/s7/`. The portable checkpoint includes their hashes and prediction checks.

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node season7/tandem/recipe.js run pilot
node season7/tandem/data.js pilot
python3 -B season7/tandem/test_fit.py
python3 -B season7/tandem/fit.py pilot --count 2
node season7/tandem/archive.js export pilot both 2
node season7/tandem/recipe.js run dev
node season7/tandem/evaluate.js save dev
node season7/tandem/cost.js pilot
```

The larger recipe uses eight training opponents, all fourteen settings, 64 starts and both seats, split across sixteen independent shards. `node season7/tandem/recipe.js run train 0 16` runs them sequentially in one process. Use `train` in place of `pilot` in the data, fit and archive commands. To prepare one four-machine package without launching it, use `node season7/tandem/recipe.js pack train 0 4 126` and `python3 -B season7/cloud/launch.py plan126.json --check`. Repeat with offsets 4, 8 and 12, choosing a fresh plan number for each group. The [cloud guide](../cloud/README.md) describes costs, quotas and cleanup.

## Five new mirror opponents

On the [transfer panel](http://127.0.0.1:8765/studies.html?study=tandemtransfer) the frozen pilot won 250 games, lost 98 and drew 52 for a 69.00% score. Paired won 232, lost 126 and drew 42 for 63.25%. The change was −5.75 percentage points [−8.25, −3.25]. Raw scored 66.13%, Centered 64.13%, Margin 65.50% and Conservative 65.13%. None improved on the pilot.

This comparison used five previously unseen policies, eight settings, five starts per cell and both seats. The simulator measured 4,400 continuations for 400 decisions over 2,367,889 ticks. Paired chose Outside on 113 decisions even though always choosing it scored 50.75%. The hindsight bound was 89.88%. Every arm was limited to 1,200 ticks. Use `node season7/tandem/evaluate.js report transfer` for the archived choices. To recreate the panel in a fresh results directory run `node season7/tandem/recipe.js run transfer` and `node season7/tandem/evaluate.js save transfer`.

## Increasing training to 157,576 games

The [larger selector](http://127.0.0.1:8765/studies.html?study=tandemtransfer) closed most of the gap to Windrose on the five unfamiliar opponents. It still loses three points of game credit across 400 games. Each architecture had two initializations and three objectives. All 24 fits shared 14,336 openings against eight opponents across fourteen settings, 118,216,001 simulated ticks in total. A decision was available in 14,324 openings. In 12,759 of those, at least two choices produced different outcomes.

| Paired objective | Four familiar opponents | Five other opponents | Change vs Windrose in points on the five, 95% interval | Switches on the five |
| --- | ---: | ---: | ---: | ---: |
| Windrose | 56.64% | 69.00% | Reference | 0 |
| Scalar features | 56.64% | 68.25% | −0.75 [−1.75, +0.13] | 174 |
| Entity attention | 57.03% | 68.38% | −0.63 [−1.50, 0.00] | 183 |
| GRU | 56.84% | 68.00% | −1.00 [−2.00, −0.13] | 118 |
| Entity attention and GRU | 55.86% | 68.25% | −0.75 [−1.63, 0.00] | 125 |

These are the same two panels used to inspect the small pilot. The 63.25% pilot score and the new 68.25% score are directly comparable. Both panels are development evidence. Varying the estimator and margin creates multiple comparisons. The scalar model with a margin changed four decisions and scored 69.13%, a half point above Windrose in 400 games. That result is too small to support switching players.

On [5,406 replayed frames](train-cost.json) the trained attention and GRU pair used 220.87 microseconds of CPU time per frame versus 205.38 for Windrose, taking the median of five passes. A prediction on one history used 488.66 microseconds. The four exports passed 384 numerical checks and 1,152 decision checks with a maximum absolute error below 0.00000024.

The first two commands summarize the portable exports. Refitting requires the raw training games and the Python dependencies above. Each command runs from the project directory. For a clean rerun keep the generated files under runs/s7 separate from the originals.

```sh
node season7/tandem/compare.js dev
node season7/tandem/compare.js transfer
export S4_MAX_WORKERS=1 S4_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node season7/tandem/recipe.js run train 0 16
node season7/tandem/data.js train
for variant in both mlp attention gru; do
  python3 -B season7/tandem/fit.py train --variant "$variant" --count 2
  node season7/tandem/archive.js export train "$variant" 2
done
node season7/tandem/cost.js train
```
