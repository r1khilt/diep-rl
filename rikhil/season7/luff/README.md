# Luff · learning when to break a stalemate

## Wider replication

The neural decision raised the score by **1.41 percentage points** on new variants of eight familiar classes. Against eight other classes its gain shrank to **0.012 points** and losses increased from 145 to 152. The more selective forest earned 15 extra wins from draws on that second panel, while two wins became a draw and a loss. These tests use the Variable pilot at speed seven. The effect can change with the underlying player.

Each actor plays 4,032 games per panel across 24 opponents and fourteen settings. Each cell has six layouts in both seats. Draws count half. The paired 95% intervals resample starts within each opponent and setting.

| Panel | Actor | Wins / losses / draws | Score | Change from Variable in points |
| --- | --- | ---: | ---: | ---: |
| [Familiar classes](http://127.0.0.1:8765/studies.html?study=lufffamiliar) | Variable | 3,759 / 133 / 140 | 94.97% | Reference |
| | Neural | 3,867 / 127 / 38 | 96.38% | +1.41 [0.97, 1.86] |
| | Selective forest | 3,837 / 126 / 69 | 96.02% | +1.05 [0.76, 1.35] |
| [Other classes](http://127.0.0.1:8765/studies.html?study=luffchanged) | Variable | 3,854 / 145 / 33 | 95.99% | Reference |
| | Neural | 3,862 / 152 / 18 | 96.01% | +0.01 [−0.22, 0.24] |
| | Selective forest | 3,867 / 146 / 19 | 96.14% | +0.15 [0.05, 0.26] |

Use `node season7/luff/large.js report familiar changed` to reconstruct the comparisons. To replay in a clean results directory run `S4_MAX_WORKERS=1 node season7/luff/large.js run familiar changed`.

## Rapid 5 and the late switch

With [24 opponents from eight familiar classes](http://127.0.0.1:8765/studies.html?study=luffquicker), the neural model with a confidence margin added 0.26 points [0.00, 0.55] over Rapid 5. With [24 variants from other classes](http://127.0.0.1:8765/studies.html?study=luffextended), the gain was 0.17 points [−0.01, 0.36]. Each comparison covers 4,032 games per player on new starts.

On the [48-class field](http://127.0.0.1:8765/studies.html?study=luffbroad), Quick used the selective forest at speed five. Its 5,034 wins, 230 losses and 112 draws beat Rapid 5 by 0.21 points [0.065, 0.372]. Careful used the same forest at speed seven and beat Variable by 0.23 points [0.074, 0.391]. Both comparisons include 5,376 games per player. Each class has a single representative in this field.

From a clean results directory run `S4_MAX_WORKERS=1 node season7/luff/large.js run quicker extended broad`. Inspect with `node season7/luff/large.js report quicker extended broad`.

## Early development

Haven 2 often beats its opponent before a new tactic could help. In longer games it can keep a safe distance until the duel times out. Luff waits at least 384 observed ticks before making a single choice. Its pilot is [Variable](../sirocco/extension.js), the Haven 2 variant with a selective Rocketeer response. The original pilot keeps running under every intervention.

On [128 fresh starts](http://127.0.0.1:8765/studies.html?study=luffdev) in both seats, the paired recurrent model scored **80.66% versus 74.61%** for the pilot. It converted 30 draws into wins and seven into losses. Nine losses became wins and six wins became losses. The roster was familiar, so these are development results.

| Controller | Wins | Losses | Draws | Score | Change from pilot in percentage points, paired 95% interval |
|---|---:|---:|---:|---:|---:|
| Variable | 155 | 29 | 72 | 74.61% | Reference |
| Always move Inside | 181 | 55 | 20 | 74.61% | 0.00 [−3.32, 3.32] |
| Always use Hook | 171 | 47 | 38 | 74.22% | −0.39 [−4.10, 3.13] |
| Always use Coast | 157 | 29 | 70 | 75.00% | +0.39 [−2.34, 3.32] |
| Raw returns | 185 | 34 | 37 | 79.49% | +4.88 [1.56, 8.20] |
| Centered returns | 185 | 33 | 38 | 79.69% | +5.08 [1.76, 8.40] |
| Paired returns | 187 | 30 | 39 | 80.66% | +6.05 [2.93, 9.18] |
| Paired with a margin | 179 | 32 | 45 | 78.71% | +4.10 [1.56, 6.64] |
| Honest regression forest | 183 | 28 | 45 | 80.27% | +5.66 [3.13, 8.20] |
| Forest with a margin | 177 | 31 | 48 | 78.52% | +3.91 [1.95, 5.86] |

The comparison weights opponents equally. Four irregular or regular settings have four starts each against eight pilots. The interval resamples starts 4,000 times within each opponent and setting, keeping seats together. Draws at 1,080 ticks earn half a point. Multiple methods share these starts. A ranking among the learned models needs a separate check. The pilot still leads against Windrose on this small sample.

## Training and measurement

* A single decision requires a recent visible target and a minimum of six sightings. The bot must be firing, at least 27% healthy and free of substantial recent damage. Object tracking starts 192 ticks before eligibility. The model reads at most eight summaries and 16 visible tracks per summary. Features include distance history, incoming object sizes, observed frame gaps, speed points, health, visible fan patterns and relative velocity. Opponent identities and future trajectory data stay outside the actor.
* The [collector](../tandem/game.js) plays the pilot first. On eligible openings, it plays all ten alternatives too, comparing decision times and observation bytes across all eleven. These include sustained changes in range and orbit, alternating phases of approach and withdrawal, and a timing-based aim correction. A recent hit can suspend a correction. This is a full-information contextual bandit over long-duration actions.
* The training set contains 256 openings including seats. Of those, 195 reached a decision, 129 had multiple distinct outcomes and 61 needed only the pilot simulation. The total was 2,206 games and 1,508,322 ticks. The development sample used 2,136 games and 1,488,422 ticks for 188 choices. All 256 development openings count in each policy score, including 68 without a choice. The small collector fixture adds 88 games.
* [Tandem](../tandem/README.md) supplies the neural value model with trainable entity attention, residual connections, a GRU and two independent fits per loss. Paired targets the advantage over the current pilot. Raw fits absolute returns. Centered fits relative to the mean across all eleven paths. Maximum PyTorch to JavaScript discrepancy was below 0.00000024 over 90 saved histories.
* Each of the 96 [regression trees](fit.js) divides layouts into two groups. Both seats stay together. One group chooses the splits. The other estimates leaf advantages over the pilot. The split criterion combines separation of action values and the estimated benefit of selecting different tactics. See [Athey and Imbens, 2016](https://doi.org/10.1073/pnas.1510489113) for the idea of separating partition selection and effect estimation. Here the simulator can measure every potential outcome directly.

The [CPU comparison](pilot-cost.json) replayed 10,089 delivered frames for five measured rounds on arm64 macOS. Median CPU per frame was 114.96 µs for the unchanged pilot, 124.39 µs for Paired and 120.44 µs for Forest. Timing the 188 one-time decisions separately gave medians of 405.03 µs for Paired and 18.69 µs for Forest. The corresponding 99th percentile wall times were 776.88 and 47.92 µs. Hardware and load matter.

## Replay and train

Run from `rikhil/` after [setup](../../README.md#setup). To inspect the portable checkpoint and validate both seats using the deployed actor, run

```sh
node season7/luff/data.js verify pilot
node season7/luff/evaluate.js report dev
node --test --test-concurrency=1 test/luff.test.js
```

To reproduce the [weights](pilot.json) and [development trajectories](dev.json) in a clean results directory, use NumPy and CPU PyTorch as in [Gust](../gust/README.md).

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node season7/luff/recipe.js run pilot
node season7/luff/data.js prepare pilot
python3 -B season7/tandem/fit.py pilot --family luff --count 2
node season7/luff/data.js export pilot
node season7/luff/recipe.js run dev
node season7/luff/evaluate.js save dev
node season7/luff/cost.js pilot
```

For a larger run use `node season7/luff/recipe.js run train 0 16`, then substitute `train` for `pilot` in the prepare, fit and export commands. The [cloud](../cloud/README.md) alternative packages four shards with `node season7/luff/recipe.js pack train 0 4 138`. Use offsets 4, 8 and 12 with distinct plan numbers for the rest. Packing alone starts no machines.

To run one actor programmatically, import `dataset` and `deployed` from [evaluate.js](evaluate.js). Pass `deployed(dataset('dev','pilot'),'Paired')` or its Forest equivalent to `createAgent` with the public arena size. The dataset call loads weights and checks the schedule. An actor receives only its usual camera frames.

## Transfer to 20 unfamiliar opponents

The initial gain **reversed** on [640 different layouts and both seats](http://127.0.0.1:8765/studies.html?study=lufftransfer). This comparison changed several things together. It doubled the number of delivery settings to eight, replaced all opponent policies and extended the horizon from 1,080 to 1,500 ticks. No single cause is identified by the aggregate score.

| Policy | W / L / D | Score | Change from pilot in percentage points with 95% interval |
|---|---:|---:|---:|
| Variable | 1,098 / 104 / 78 | 88.83% | Reference |
| Paired recurrent | 1,105 / 143 / 32 | 87.58% | −1.25 [−2.30, −0.23] |
| Paired with a margin | 1,119 / 127 / 34 | 88.75% | −0.08 [−0.94, +0.78] |
| Regression forest | 1,113 / 134 / 33 | 88.24% | −0.59 [−1.52, +0.39] |
| Forest with a margin (Careful) | 1,129 / 116 / 35 | 89.57% | +0.74 [+0.04, +1.41] |

The [record](transfer.json) represents 8,580 simulations and 5,273,725 ticks. Of 1,280 games per controller, 730 reached the decision and 352 had different outcomes among the eleven options. The recurrent model turned 46 draws into wins and 44 wins into losses. Against the two Annihilator pilots alone it forfeited 15.5 points out of 128. Careful intervened 258 times, compared with 622 for Paired. The small positive interval for Careful excludes selection among the many methods. We kept Variable as the default for further tests.

Recompute from the stored outcomes with `node season7/luff/evaluate.js report transfer pilot`. To repeat collection in a fresh results directory, run `S4_MAX_WORKERS=2 node season7/luff/recipe.js run transfer` followed by `node season7/luff/evaluate.js save transfer pilot`.

## Delaying a change until a stream appears

The [stream gate trial](http://127.0.0.1:8765/studies.html?study=luffshield) allowed a late Luff choice only after detecting repeated small circles, retiring it for the duel on a large circle or recognized Spread Shot fan. Eight opponents each faced six delivery settings, three starts and both seats. All 36 mirror games retained the pilot's outcome, duration and health with the gate enabled.

Of 288 games Variable won 253, lost 28 and drew seven. Guarded, the recurrent model behind this check, won 255, lost 29 and drew four. The gain of 0.17 points has a paired interval of [−1.56, +2.08]. The corresponding tree lost 0.69 points, with both points lost against Penta Shot. This first check does not justify deploying it. Run `node season7/luff/filter.js run shield` and `node --test test/steering.test.js` from `rikhil/`.

## Larger fit and a fresh comparison

The [larger fit](train.json) used **93,588 simulated games** on 12,288 openings across 16 shards. In 8,130 openings a choice became possible. In 4,647 of those the choices led to different results. The six neural fits used the same 63,670,401 ticks as the 96-tree forest. Maximum error across 90 network checks between PyTorch and JavaScript was below 0.00000024.

On the existing [20-opponent development panel](http://127.0.0.1:8765/studies.html?study=lufftransfer), LargeCareful made a change 289 times and scored 90.00% with 1,125 wins, 101 losses and 54 draws. Variable scored 88.83%. The paired difference was +1.17 points [0.66, 1.68]. LargeRaw scored 89.84%, LargeMargin 89.73% and LargePaired 89.49%. Each used the existing 8,580 continuations. This development panel helped select the models for the next test.

The following [fresh results](http://127.0.0.1:8765/studies.html?study=lufffresh) use eight new variants and both seats on 64 layouts. Scores count draws as half. Intervals resample layouts within opponent and setting. Two layouts per cell make the intervals sensitive to individual games.

| Player | Wins / losses / draws | Score | Change from own pilot in points, 95% interval |
| --- | ---: | ---: | ---: |
| Variable | 113 / 7 / 8 | 91.41% | Reference |
| Careful | 121 / 5 / 2 | 95.31% | +3.91 [1.95, 5.86] |
| Margin | 118 / 7 / 3 | 93.36% | +1.95 [0.39, 3.52] |
| Raw | 122 / 3 / 3 | 96.48% | +5.08 [2.34, 7.42] |
| Rapid 5 | 114 / 12 / 2 | 89.84% | Reference |
| Quick | 117 / 8 / 3 | 92.58% | +2.73 [0.39, 5.08] |

Quick puts the same selective forest on Rapid 5. One earlier win became a draw. Three losses and one draw became wins, and another loss became a draw. This experiment by itself does not establish the best architecture across all classes.

The [timing run](train-cost.json) used 10,089 delivered frames. The median CPU cost per frame was 120.41 µs for Variable, 126.85 µs with the paired recurrent network and 127.81 µs with the forest. The one-time decision took a median 401.06 µs for the paired network and 26.89 µs for the forest.

To reproduce the larger fit in a clean run directory and examine both comparisons, run the following from `rikhil/` with the setup above.

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node season7/luff/recipe.js run train 0 16
node season7/luff/data.js prepare train
python3 -B season7/tandem/fit.py train --family luff --count 2
node season7/luff/data.js export train
node season7/luff/cost.js train
node season7/luff/large.js run fresh
node season7/luff/large.js report transfer fresh
```
