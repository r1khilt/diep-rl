# Kepler • predicting where a visible opponent will go

Run `npm run duel -- 1799230035 Hunter lag7 1 60 Kepler` from `rikhil/` to replay a win at 8.56 seconds with 48 health remaining. Substituting Lumen loses at 10.12 seconds. This is a selected example from a small simulator study.

## What the model sees

The player keeps Lumen's build and the underlying Auriga pilot. It can change the aim point once the camera interval and the relationship between earlier commands and visible releases have stabilized. Its inputs are the rounded camera and public map size. A non-two-tick interval disables the correction. The pilot receives neither the identity of its opponent nor the name of a timing condition.

[The encoder](vision.js) aligns 41 history and geometry features with the line of sight. Up to eight nearby objects contribute ten features each. Motion comes from matching visible shapes on consecutive frames. A masked attention layer pools the objects with a learned query. The full model adds the pooled representation and a 32-unit GRU through separate residual connections. Memory resets after a long disappearance or 32 observations, with the same resets during training and play.

The model predicts corrections to a drag-only trajectory at 13 horizons from 4 to 80 ticks. Its auxiliary head estimates absolute lateral error with the trajectory target detached. The Conservative variant uses that estimate to interpolate with linear tracking. This is supervised trajectory learning inside a fixed controller. These measurements do not establish that an RL objective improved the controller.

## Prediction and inference

Lumen generated 2,880 simulator games for the matched comparison, 1,760 additional games on ordinary and irregular feeds, and 480 diagnostic games with disjoint opponent checkpoints. Only the offline target builder sees future positions. Two replicas per variant used the same 425,592 usable training frames, ordering, reflection draws, optimizer and 12 epochs. Mixed added 411,339 usable frames. The diagnostic set had 63,999 usable frames.

| Forecast | Mean absolute lateral error at 32 ticks in pixels | Median CPU µs per delivered frame |
| --- | ---: | ---: |
| Monsoon inside Lumen | 79.55 | 126.54 |
| Flat | 64.67 | 130.75 |
| Uniform object pooling | 64.04 | 138.68 |
| Attention | 63.93 | 134.76 |
| GRU | 61.62 | 139.12 |
| Kepler with attention and GRU | 61.12 | 149.69 |
| Mixed with additional data | 61.65 | — |

[Prediction errors](diagnostic.json) use 46,228 shared visible examples at this horizon. The small difference between Kepler and the GRU alone needs replication. [CPU times](cost.json) cover the entire pilot on the same 4,714 camera frames in seven passes. Machine load affects these timings.

## Paired development games

Each comparison replays the same starts from both seats. Scores count wins plus half of draws. Brackets give 95% paired bootstrap intervals in percentage points, resampling starts within each fixed opponent and setting. The first screens use selected classes, two starts per cell and several variants. They are exploratory.

| Comparison | Games per pilot | Lumen score | Candidate score | Difference in points |
| --- | ---: | ---: | ---: | ---: |
| [Kepler, twelve classes](screen.json) | 144 | 91.32% | 92.36% | +1.04 [−1.74, 3.82] |
| [Conservative, eight other classes](blend.json) | 96 | 91.67% | 96.88% | +5.21 [2.08, 9.38] |
| [Extended, longer even delays](optical.json) | 120 | 50.83% | 84.17% | +33.33 [27.50, 39.17] |
| [Mixed, ordinary two-tick delivery](routine.json) | 160 | 91.56% | 88.44% | −3.13 [−5.31, −0.94] |
| [Kepler, 36 altered opponents](recheck.json) | 720 | 90.14% | 93.19% | +3.06 [1.53, 4.65] |
| [Solis, 48 fixed classes](broader.json) | 576 | 54.60% | 91.23% | +36.63 [34.55, 38.63] |
| [Shield, same 48 classes](broader.json) | 576 | 54.60% | 92.80% | +38.19 [36.20, 40.10] |

The 36 altered pilots cover the same twelve classes as the first screen, with distinct checkpoints. On five delayed feeds Kepler won 668, lost 46 and drew six. Lumen won 645, lost 67 and drew eight. Kepler gained 2.36 points from one seat and 3.75 from the other. It improved against 17 opponents, tied 12 and regressed against seven. Resampling entire opponents gives a wider interval of [0.83, 5.62]. Conservative's gain fell to 1.60 points with an opponent interval of [−0.21, 3.61].

Flat tied Kepler on the first screen. On longer even delays, simply extending the timing rule with linear tracking reached 73.33%. Extended also changes the eligible silhouettes and uses Mixed, so the full 33.33-point gain includes more than the network. The ordinary-feed regression motivated Solis, which leaves Lumen in place and adds a separate correction only on stable even release offsets from 6 to 12. Shield adds uncertainty weighting to that correction. Haven 2 remains the arena default.

The broader panel keeps the same three delay settings and expands to 48 classes. Shield won 533, lost 40 and drew three. Lumen won 308, lost 255 and drew 13. Shield improved against 32 classes, tied 13 and regressed against three. Resampling whole opponents gives [+27.86, +48.18] points. The two candidate rows share Lumen's 576 games.

## Reproduction

Use the [parent setup](../../README.md#setup) and run these commands in `rikhil/`. The frozen comparisons and JavaScript model verification need no Python or raw trace archive.

```sh
node season7/kepler/fit.js verify
node season7/kepler/fit.js verify mixed
node season7/kepler/recipe.js report screen blend recheck
node season7/kepler/phase.js report optical routine broader
node season7/kepler/audit.js recheck broader
node --test --test-concurrency=1 test/kepler.test.js test/lumen.test.js
```

For a full single-worker rebuild use a clean checkout with Python 3.12, NumPy 2.5.5 and PyTorch 2.15.0. The commands below regenerate the tracked exports. Keep intermediate files under the ignored `runs/s7/` directory. Collection verifies completed 16-game chunks against their manifest. The game runner refuses to overwrite an existing local result. Use `save` in place of `run` to validate a completed local panel.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
export VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
PY="${PY:-python3}"
mkdir -p runs/s7
"$PY" -B season7/kepler/test_train.py
node season7/kepler/collect.js run learn tune regular
node season7/kepler/features.js learn tune regular
for i in 0 1
do
  "$PY" -B season7/kepler/train.py --replica "$i" both flat pool attention memory
  "$PY" -B season7/kepler/train.py --mixed --replica "$i" both
done
node season7/kepler/fit.js export
node season7/kepler/fit.js export mixed
node season7/kepler/diagnose.js
node season7/kepler/recipe.js run screen blend recheck
node season7/kepler/phase.js run optical routine broader
node season7/kepler/recipe.js cost
```

The exporter checks the JavaScript implementation against 1,200 PyTorch outputs across the twelve saved replicas. On these exports the largest absolute difference was below 0.00000025. Platform differences can change fresh training runs.
