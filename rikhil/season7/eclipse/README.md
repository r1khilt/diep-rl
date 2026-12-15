# Eclipse

Eclipse asks whether a Spread Shot pilot can improve against Hybrid, Skimmer and Annihilator by predicting the chance of a win, draw and loss for each tactical option. It watches only the delivered camera and its own commands. The base pilot is the accelerated version of [Helios Press](../helios/).

## Training

The controller waits for a moving circle of radius 24 or 33 over at least three sightings and a recently visible opponent. It projects its queued movement and estimates exposure for eight directions and coasting. The network sees these estimates, the pilot's proposed command, health, recent damage, motion and up to the encoder's maximum number of visible objects. [The feature encoder](index.js) excludes simulator state, opponent identity, seat, game length and feed settings.

The first collection uses two evolving training opponents from each class and reserves seven others. Each start is played from both seats. The sampler chooses one of the first four decision indices **before** the game. It plays the original pilot through that index. If the index is reached, ten additional games try each alternative exactly once for up to 92 ticks before returning to the original pilot. All alternatives must have the same history up to that choice. In evaluation, repeat policies can intervene more than once. The First and Once controls test that change.

The pilot collection contains 726 games, 596,220 ticks and 3,910 recorded decisions. Of 96 start-seat pairs, 63 reached their selected decision. An alternative changed the terminal result in 29 of those 63. All seven methods share those exact games. Each method has two independent initializations.

| Method | Encoder | Training target |
| --- | --- | --- |
| Flat | MLP | Three outcomes |
| Eye | Entity attention | Three outcomes |
| Memory | GRU | Three outcomes |
| Joint | Entity attention and GRU | Three outcomes |
| Layers | Joint plus a learned readout over depth | Three outcomes |
| Contrast | Joint | Three outcomes plus squared error in the advantage over the pilot |
| Mean | Joint | Return differences relative to the pilot |

For each categorical fit, two networks supply the win and loss logits. Draw has logit zero. Apply softmax separately for each action, take the expected return and compare it to leaving the pilot alone. The replicas vote by mean advantage. The default margin is 0.04 in units where a win is +1 and a loss is −1. The optional risk penalty increases the cost of losses. The conservative variant subtracts a multiple of the disagreement between replicas. The scalar control has one network per initialization, so the simulation budget matches but parameter counts differ. The depth readout is a small ablation on a shallow residual network.

## Initial evidence

Scores award half a point for a draw. The first panel uses seven opponents excluded from training, two layouts per setting in both seats, and three settings. The second uses 21 mutations of those seven opponents and two settings.

| Controller | First, 84 games each | Mutations, 168 games each | Median CPU µs per frame |
| --- | ---: | ---: | ---: |
| Press | 80.36% | 79.76% | 66.7 |
| Flat | 80.36% | 78.57% | 75.9 |
| Eye | 79.76% | — | 80.5 |
| Memory | 80.95% | — | 75.0 |
| Joint | 79.17% | 80.06% | 74.7 |
| Layers | 77.98% | — | 78.4 |
| Contrast | 78.57% | 79.46% | 76.7 |
| Mean | 81.55% | 80.36% | 71.5 |

Mean's differences from Press were +1.19 percentage points with a 95% paired-start interval of −2.98 to +5.36 and +0.60 with an interval of −2.68 to +3.87. These data do not establish an improvement. The timing replay covered 6,517 common frames in 28 streams on arm64 macOS, five passes each. Timing varies with the machine and game mix. PyTorch and JavaScript agreed on all 598 stored probe decisions. The maximum absolute logit or value error was below 0.000001.

On 24 different variants in two full-rate settings, Joint won 179, drew 11 and lost two in 192 games. Press won 171, drew 21 and lost none. Joint's score was 96.09% compared with 94.53% for Press. Its opponent-level interval still spans zero. Mean scored 94.27% on this panel.

## Asymmetric delay

On [three camera settings affecting only the candidate](shift.json), Press scored 73.81% in 84 games. Joint scored 64.29%, a paired-start difference of −9.52 points with a 95% interval of −15.48 to −2.38. Mean scored 70.24%, Memory 69.64% and the fixed Long option 66.07%. Shared timing during fitting did not prepare Joint for this asymmetric setting. Keep the pilot as the reference in this regime.

Across [48 classes](safe.json) and two camera settings, Dodge matched the pilot's 378 wins, three draws and three losses exactly. Long turned one win into a loss. The panel is small within each class.

## Reproduction

From `rikhil/`, with Node 26.5, verify the portable models and results, then play a local duel.

```sh
node season7/eclipse/archive.js verify eclipsepilot
node season7/eclipse/recipe.js report first fixed actions other regular shift safe
node --test --test-concurrency=1 test/eclipse.test.js
node season6/play.js 2009852000 HeliosPress arena 0 60 EclipseMean
```

From a clean checkout, use a Python environment with NumPy and CPU PyTorch. The export checks the existing artifact for exact reproducibility. Use a separate checkout for a different PyTorch version. No provider account is needed.

```sh
export S4_MAX_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/eclipse/data.js run eclipsepilot
python3 -B season7/eclipse/learn.py eclipsepilot
node season7/eclipse/archive.js export eclipsepilot
node season7/eclipse/recipe.js run first fixed actions other regular shift safe
node season7/eclipse/recipe.js cost
```

The larger recipes are `eclipsefirst`, `eclipsestride` and `eclipselong`. Their maximum game counts are 34,848, 121,968 and 100,320 respectively. Actual counts depend on how often the chosen decision is reached. Each recipe has separate starts and three initializations per method.
