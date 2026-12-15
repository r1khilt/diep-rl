# Fjord

Fjord tests a second opportunity to change course during a Spread Shot mirror. The [small comparison](http://127.0.0.1:8765/studies.html?study=fjorddev) found **no convincing advantage** over Rapid 5. The fitted rule earned 48.5 points in 96 games, the same as Rapid 5.

## What the policy can change

The player always enters with Rapid 5's level-45 build. The full-rate specialist can choose the original movement, a wider neural response from Gyre or a closer fixed response. It makes the first decision at the first eligible observation from tick 64 and the second from tick 256, with at least 64 ticks between them. It can keep its previous response or switch back. Aim stays with the original controller. An incoming view outside the specialist's conditions falls back to the pilot.

Each decision sees up to six sampled camera observations. The network takes 40 scalars and up to 16 visible object tracks per observation. The complete version adds a two-head, masked attention output to the scalar representation, applies a residual feedforward layer and adds the hidden state of a 24-unit GRU. The scalar, attention-only and GRU-only controls use the same training games. Each fit uses two random initializations. The four exported checkpoints passed 320 comparisons to PyTorch with maximum absolute error below 0.00000005.

The collector plays up to nine continuations for each opening. It reruns each alternative from the same start and checks byte-for-byte equality of every observation used by the policy before the alternatives diverge. If the game ends before the second decision, the collector plays that branch only once. The evaluator can read only the first history and the second history actually reached by its first choice. [Tests](../../test/fjord.test.js) compare those paths to fresh simulations through the deployed actor.

## Training methods

* **Commit** predicts the return from each strategy when held through the entire game. **Late** keeps Rapid 5 until the second decision.
* **Fitted** learns the later action values first. It partitions complete layouts, including both seats and every branch, into three folds. The realized outcome chosen by a late model trained on the other two folds becomes the target for the first decision. This avoids labeling the first decision with a late model that already saw the outcome. The final late model uses all training layouts.
* **Joint** optimizes the expected return of both categorical policies by summing over all measured paths. An entropy bonus and a centered value loss regularize both models. Deployment chooses the largest logit.
* **Careful** is Fitted with a 0.08 bias toward the current action. **First** holds the initial Fitted choice. Nine fixed policies give the full set of non-learning comparisons.

The training return is the signed game outcome plus 0.18 times the terminal health fraction difference. Reported game scores use only the result, with half credit for a draw.

## Development results

The pilot trained on 864 games and 729,550 ticks. Only 22 of 96 openings gave different outcomes across the available options. The development panel used 860 games and 932,914 ticks on 48 different starts in both seats against the same four pilots. It used three settings and a 1,100-tick limit. Only 19 openings had a change of result. Each row below reads the same development panel. Intervals resample both seats together within each fixed setting and opponent.

| Controller | Wins / losses / draws | Score | Change from Rapid 5 in points, 95% interval |
| --- | ---: | ---: | ---: |
| Rapid 5 | 5 / 4 / 87 | 50.52% | Reference |
| Wide, best fixed pair on training | 2 / 2 / 92 | 50.00% | −0.52 [−3.13, +1.56] |
| Commit | 4 / 2 / 90 | 51.04% | +0.52 [−1.56, +2.60] |
| Late | 4 / 1 / 91 | 51.56% | +1.04 [−0.52, +2.60] |
| Fitted | 3 / 2 / 91 | 50.52% | 0.00 [−2.08, +2.08] |
| Joint | 4 / 2 / 90 | 51.04% | +0.52 [−2.08, +3.13] |

On [7,200 common frames](pilot-cost.json) the median CPU time over five passes was 109.76 microseconds per frame for Rapid 5 and 112.51 for Fitted. The separate timing of 382 decision histories took 179.24 microseconds per choice for the complete model, 35.58 for the scalar model, 190.01 for attention alone and 78.98 for the GRU alone. These measurements depend on the machine and workload.

## Larger experiment

Sixteen training shards covered 6,400 openings. The 57,556 physical games used 76,095,482 ticks. Four openings ended before the first decision. Of the rest, 2,530 had different outcomes depending on the chosen branch. A later change alone mattered in 3,607 of 19,182 eligible continuations. The training-selected fixed pair kept Rapid 5 at both decisions.

The table gives scores with half credit for draws. Each column uses the same exact game trees for 33 rules. The first column repeats the training opponents on new layouts, the second uses eight different pilots, and the third uses 14 evolving Spread Shot opponents. Each layout is played from both seats.

| Policy | New starts, 1,920 games per policy | Other rivals, 1,920 | Evolving, 1,680 |
| --- | ---: | ---: | ---: |
| Rapid 5 | 50.36% | 48.85% | 87.77% |
| Commit | 50.23% | 48.49% | 83.87% |
| Late | 50.03% | 48.91% | 84.73% |
| Fitted | 49.79% | 48.15% | 83.39% |
| Careful | 50.39% | 48.88% | 87.83% |
| Joint | 49.77% | 49.27% | 83.63% |

Careful adds 0.08 to the score for retaining the current movement. Against the evolving opponents it drew two games Rapid 5 would otherwise have lost, for a net gain of one point. Fitted had 142 fewer wins than Rapid 5. None of the learned policies earned a clear overall promotion. Full-rate mirrors still produced many draws.

The [new-start](check-sheet.json), [other-rival](hold-sheet.json) and [evolving](adapt-sheet.json) sheets store the 49,532 simulated continuations once. Each policy's digit at position *i* selects its measured outcome for opening *i*. The accompanying mask records which decisions occurred. The exporter validates the full observation histories before discarding them and checks that every selected score reconstructs. Four portable models passed 320 Python-to-JavaScript checks with worst absolute error below 0.0000001.

The [scaled CPU measurement](train-cost.json) used the same 7,200 frames and 382 decision histories as the pilot. Median CPU time was 109.16 µs per frame for Rapid 5 and 112.18 for Fitted. Per choice, the scalar network took 34.87 µs, attention 167.15, GRU 79.51 and the combination 204.29.

## Reproduce

From the project directory, run the first two commands to inspect the checked-in pilot. Regeneration needs the simulator, NumPy, PyTorch and a fresh local output directory.

```sh
node season7/fjord/evaluate.js dev
node season7/fjord/portable.js report check hold adapt
node --test test/fjord.test.js
export S4_MAX_WORKERS=1 S4_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python3 -B season7/fjord/test_fit.py
for stage in smoke pilot dev; do
  node season7/fjord/recipe.js run "$stage"
  node season7/fjord/recipe.js save "$stage"
done
node season7/fjord/data.js pilot
for v in both mlp attention gru; do
  python3 -B season7/fjord/fit.py pilot --variant "$v" --count 2
  node season7/fjord/archive.js export pilot "$v"
done
node season7/fjord/cost.js pilot
```

For the larger experiment, run `node season7/fjord/recipe.js run train 0 16` and use train in the data, fit and export commands. The training-league roster comes only from training checkpoints. Run the following in a clean output directory to repeat all three evaluation panels.

```sh
for stage in check hold adapt; do
  node season7/fjord/recipe.js run "$stage" 0 4
done
node season7/fjord/portable.js export check hold adapt
node season7/fjord/cost.js train
```
