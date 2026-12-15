# Quasar chooses a tactic during a Spread Shot duel

Play [Quasar with equal builds](http://127.0.0.1:8090/play/quasar/) or take speed five against [Quasar](http://127.0.0.1:8090/play/quasarfast/), [Press](http://127.0.0.1:8090/play/quasarpress/) and [Guard](http://127.0.0.1:8090/play/guardfast/). These rooms use the local simulator. Start them from `rikhil/` with `npm run arena`.

## What the pilot learned

After 240 ticks, a confirmed mirror and a visible target allow a decision. A recent hit, low health or lost visibility can suspend a correction. On eligible frames the controller can keep Strand or select one of ten changes to movement and aim. Each choice lasts up to 148 ticks. The base pilot continues to run on every delivery. Quasar keeps Strand's level-45 speed-two build for the whole round. It gets the rounded camera, its command history and the arena size. No opponent identifiers, opponent health, true delay or simulator coordinates enter the policy.

The [small collection](quasarsmall-fit.json) paired 40 starting situations with five exploratory continuations and one unmodified Strand run per situation. All 240 games reached a decision. The 1,619 decisions include repeated decisions within games. Sixteen of the 40 situations produced different terminal results across continuations. The first exploratory choices are distinct within a group. Later choices take the original pilot with probability 0.25 and each alternative with probability 0.075.

Each of the six training methods used this same collection, two initializations, 16 epochs and 32 hidden units. The exported policy averages the two networks' outputs. An action must beat the pilot's output by 0.045 for value models or 0.12 for policy models. Network inputs include 40 features and up to 16 tracked objects with 16 features each. Flat and Advantage omit the object inputs and recurrent state.

| Model | Architecture | Training signal | W / D / L | Score | CPU µs per frame |
| --- | --- | --- | ---: | ---: | ---: |
| Strand | Frozen pilot | — | 13 / 40 / 11 | 51.56% | 201.4 |
| Guard | Earlier pressure rule | — | 14 / 42 / 8 | 54.69% | 211.2 |
| Flat | MLP | Double Q with Retrace | 15 / 38 / 11 | 53.13% | 244.7 |
| Double | Object attention + GRU | Double Q with Retrace | 16 / 40 / 8 | 56.25% | 245.2 |
| Deep | Object attention + GRU + depth attention | Double Q with Retrace | 14 / 41 / 9 | 53.91% | 245.1 |
| Monte | Object attention + GRU | Monte Carlo | 23 / 30 / 11 | 59.38% | 242.8 |
| Actor | Object attention + GRU | Advantage-weighted regression | 13 / 38 / 13 | 50.00% | 248.2 |
| Advantage | MLP | Advantage-weighted regression | 18 / 38 / 8 | 57.81% | 240.6 |

These are [development results](http://127.0.0.1:8765/studies.html?study=quasarpilot) with 64 games each against four rivals and four settings. A draw receives half credit. Monte converted ten Strand draws to wins and one to a loss. The 7.81 point score gain over Strand has a paired 95% interval of 1.56 to 14.06 points on this panel. The interval does not account for selection among six methods or for roster changes. Quasar in the local arena loads this exploratory Monte checkpoint. [The fixed-action screen](http://127.0.0.1:8765/studies.html?study=quasartactics) has different starts. Its Guard and Nudge apply the Quasar timing and eligibility rules. The Guard baseline in the table applies Pulsar's original rules.

[Inference cost](cost.json) is the median of seven CPU-time measurements over 7,187 common delivered frames recorded from Strand. It includes the frozen pilot and all tracking. The [export check](archive.js) replays 900 scalar comparisons to PyTorch with maximum absolute error below 0.000001.

## Transfer to twelve different opponents

The [first replication](http://127.0.0.1:8765/studies.html?study=quasarrepeat) used three paired starts in each of four settings. Each pilot played 288 games. Guard used its original activation conditions. Press used the same eligibility checks as the learned actions and always chose the same approach.

| Policy | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Strand | 154 | 119 | 15 | 74.13% |
| Guard | 166 | 109 | 13 | 76.56% |
| Press | 194 | 75 | 19 | 80.38% |
| Constant Nudge | 162 | 112 | 14 | 75.69% |
| Double | 176 | 91 | 21 | 76.91% |
| Monte | 180 | 87 | 21 | 77.60% |
| Advantage | 186 | 80 | 22 | 78.47% |

The small Monte policy beat Strand by 3.47 points [0.69, 6.25] when resampling paired starts. The interval widened to [−1.04, 7.47] when resampling opponents. Press led this panel and the [separate test of fixed actions](http://127.0.0.1:8765/studies.html?study=quasarclose). Its lead is a reason to keep this simple control in future evaluations.

## Stronger mirrors

The [direct panel](http://127.0.0.1:8765/studies.html?study=quasardirect) pairs five starts per condition and rival in both seats. The opponents are Strand, Vortex, Haven 2, Guard and Nudge. Each policy plays 250 games. This is a development comparison against related policies.

| Policy | W / D / L | Score |
| --- | ---: | ---: |
| Strand | 28 / 209 / 13 | 53.00% |
| Guard | 39 / 200 / 11 | 55.60% |
| Press | 61 / 168 / 21 | 58.00% |
| Monte | 54 / 180 / 16 | 57.60% |
| Advantage | 53 / 178 / 19 | 56.80% |

Monte gained 4.60 points over Strand [2.00, 7.00] on paired starts. Press gained 5.00 [2.60, 7.40]. Press won seven more games than Monte and lost five more, a net difference of one match point across 250 games. The large draw count remains the main obstacle on this panel.

## Learning rules

The [value trainer](../gust/fit.py) uses a dueling value head, an action penalty and a paired first-action contrast. The terminal result is −1, 0 or 1. The training harness uses a health difference potential with zero terminal potential. Both value targets share three Monte Carlo warmup epochs. For Retrace, the current network selects the next greedy action and the preceding epoch prices it. Trace carry is 0.7 for a matching continuation and zero after an off-policy choice. Monte keeps the sampled terminal return throughout.

The [policy trainer](learn.py) fits advantage-weighted actions with the known sampling log probabilities added to its logits. It estimates value from sampled outcomes and centers the opening decision on the matched group's mean return. The pure pilot trajectory contributes to that comparison and is excluded from action likelihood. At deployment, the learned log ratios are compared without the behavior prior.

The [object encoder](../memory/model.py) uses a two-head query over visible object tokens, a zero-value token and masked padding. Ordinary residual connections add attention, feed-forward and recurrent outputs. Deep instead learns a query over the normalized outputs of four stages, mixing their original values. This small depth experiment is inspired by [Attention Residuals](https://arxiv.org/abs/2603.15031). Its lower score on this screen gives no evidence of a depth advantage. Other references include [Retrace](https://arxiv.org/abs/1606.02647), [Double Q-learning](https://arxiv.org/abs/1509.06461) and [advantage-weighted regression](https://arxiv.org/abs/1910.00177).

## Reproduce

From `rikhil/`, use Node 26.5.0. The exported networks and game reports require no Python or cloud account.

```sh
node season7/quasar/archive.js verify quasarsmall
node season7/quasar/recipe.js report tactics pilot close repeat direct
node --test --test-concurrency=1 test/quasar.test.js
npm run duel -- 1792770303 Haven2 arena 1 60 Quasar
```

To repeat training from a clean checkout, use a Python 3.12 environment with PyTorch 2.15.0 and NumPy 2.5.5. Intermediate trajectories and fits stay under `runs/s7/`. Run the last two commands to repeat the evaluations and cost measurement. CPU times vary by machine.

```sh
export S4_MAX_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/quasar/data.js run quasarsmall
python3 -B season7/quasar/learn.py quasarsmall
node season7/quasar/archive.js export quasarsmall
node season7/quasar/recipe.js run tactics pilot close repeat direct
node season7/quasar/recipe.js cost
```

The larger schedules `quasar`, `quasarplus` and `quasarfast` use disjoint starts. The first two schedules mix camera timings. The last uses full-rate play only. Replace `quasarsmall` in the collection, training and export commands to train the larger ensembles. The script verifies an existing export before accepting a refit. To retain a different fit, run the export in a separate clean directory without a prior fit at the target path.
