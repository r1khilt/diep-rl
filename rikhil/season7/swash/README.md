# Swash

Swash chooses between two existing Spread Shot pilots during a duel. In **1,152 matched games per policy on fresh starts**, Swash lost 92 times and Dual 5 lost 112. Swash also won six fewer games. Its score improved by 0.61 percentage points with a 95% paired interval of 0.00 to 1.26. A feed-forward attention model scored about the same. These results leave the value of recurrence unresolved.

## What the controller sees

PrismArc recognizes a mirror from visible objects. Swash only acts on the first eligible decision after 24 elapsed ticks, with a two-tick interval throughout the observed prefix. It has 12 frames with 24 features per frame, including relative motion, health changes, distances to walls, the geometry of both fans and a speed estimate from tracked objects. Positions use axes along and across the line of sight. Inference has no access to the opponent name, actual build, seed, delay settings, future frames or simulator state.

The original continuation is Rapid 5. Dual 5 switches to Gyre's two-tick controller. Each can replay the same command and observation prefix until the choice. We independently reran both pilots up to that point for every example. The collector checks the recorded pre-decision commands and encoded history for equality. The label comes from the two actual terminal outcomes in [the Gyre experiments](../gyre/paired.js). No extra game is counted when selecting a continuation from the archive. The dispatcher tests also run complete games with the exported selector, covering both choices and both seats.

## Fitting

The network predicts nine probabilities for the joint pair of loss, draw and win outcomes. A win earns one point and a draw earns half. Each ensemble averages three probability vectors. Swash selects Rapid 5 when the expected advantage of Dual 5 minus 0.12 times its predicted excess loss probability is below −0.03. Other predictions keep Dual 5.

We fit four encoders on 3,072 matched examples against 26 opponents. Outcomes differed in 1,184 examples. Each encoder used the same minibatch order, 16 hidden units, ten epochs, AdamW and three seeds. Five opponent folds kept the two seats, starts and conditions of each opponent together. A sixth fit used all training opponents, giving 72 fits overall. The JavaScript exporter verifies 336 logit vectors against PyTorch.

| Encoder | Cross-fitted decisions to keep Rapid 5 | Net game points over Dual 5 | Losses avoided |
| --- | ---: | ---: | ---: |
| Last frame | 64 | 15 | 26 |
| Temporal attention | 206 | 20 | 42 |
| GRU | 142 | 18 | 36 |
| Residual GRU and temporal attention | 198 | 26.5 | 48 |

These are development results. The last model adds the recurrent output to the per-frame embedding. Its last frame queries all twelve embeddings and adds their attention-weighted values to the readout. The attention axis here is time.

## Fresh starts

The test reused twelve familiar opponents with new layouts. Each policy had twelve starts per opponent on four delivery settings, playing both seats. Intervals resample matched starts within each setting and opponent, keeping seats together. They do not adjust for multiple comparisons.

| Controller | Wins | Losses | Draws | Score | Change vs Dual 5 in points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rapid 5 | 170 | 165 | 817 | 50.22% | −18.19 [−20.44, −15.97] |
| Dual 5 | 536 | 112 | 504 | 68.40% | Reference |
| Last | 533 | 98 | 521 | 68.88% | +0.48 [0.00, 0.95] |
| Attention | 532 | 93 | 527 | 69.05% | +0.65 [0.09, 1.26] |
| Memory | 528 | 98 | 526 | 68.66% | +0.26 [−0.30, 0.87] |
| Swash | 530 | 92 | 530 | 69.01% | +0.61 [0.00, 1.26] |

On 600 matched full-rate or irregular games per policy, Gyre 5 and Dual 5 produced identical outcomes. In a separate timing test on Vortex's own 4,800 delivered frames, Vortex with Swash used a median 189.3 microseconds of CPU per frame, compared with 189.1 for Vortex. The selection runs once. These averages include the rest of the controller and exclude construction.

## Reproduction

Run from the project directory with Node 26, NumPy and CPU PyTorch available. The first command checks the archived decision inputs. A clean copy without the three Swash prefix files can regenerate them with `node season7/swash/collect.js run rivalhalf trainedhalf nexthalf`. The Gyre terminal panels are included. Keep the separate fresh-layout data out of training.

```sh
mkdir -p runs/s7
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
node season7/swash/collect.js check rivalhalf trainedhalf nexthalf
node season7/swash/collect.js targets rivalhalf trainedhalf
python3 -B season7/swash/fit.py
node season7/swash/fit.js export
node season7/swash/study.js report rivalhalf trainedhalf nexthalf
node season7/gyre/paired.js report pairedcontrol
node --test --test-concurrency=1 test/swash.test.js
```

The [new-opponent panels](study.js) run the exported policies directly. Use `node season7/swash/study.js run initial check` for a small full-game replication in an empty run directory. The other four panels cover durable and mobile opponents, deployment within Vortex and a league replication. The [timing record](cost.json) includes stream seeds and controller order is rotated over seven measured rounds.

## Full-policy replays

On the [new five-opponent screen](http://127.0.0.1:8765/studies.html?study=swashinitial), Swash finished 34/11/75 in win/loss/draw order. That is 59.58% against 56.67% for Dual 5, a paired change of +2.92 percentage points [0.83, 5.42]. Attention scored 60.00% and Memory 59.58%. With 120 games each, the difference between architectures is small. All 96 [full-rate and irregular controls](http://127.0.0.1:8765/studies.html?study=swashcheck) had unchanged outcomes inside Vortex. These two studies ran 912 complete simulations.
