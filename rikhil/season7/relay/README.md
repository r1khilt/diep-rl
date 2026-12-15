# Relay

[Rapid 5](../sundial/README.md) can break a stalemate, but changing course can turn a win into a loss. Relay learns **when to let Rapid take over** from the speed-five Variable controller. It compares an immediate takeover with waiting for another opportunity. After six declined offers the pilot keeps control.

## One decision with several possible times

The standard Rapid stream gate, health conditions and Spread Shot safeguard apply throughout. The frozen recurrent Double Q model sees each decision frame. When it suggests an action other than holding, Relay observes the recommendation, 29 scalar features including visible timing, health, geometry and equipped speed, and as many as 16 public object tracks. It can accept or decline. A decline executes the original controller. The next decision window opens at least 96 ticks later. Accepting gives Rapid control for the remainder of the duel under its usual safety checks.

The [collector](game.js) first plays the pilot until the end. For every offer on that path it replays from tick zero, rejecting earlier offers and accepting this one. It checks the exact time and every feature byte against the initial history up to the decision. A game with no offers costs one simulation. A game with six costs seven. These paths cover the action chosen by **any** causal stopping rule for this frozen proposal process. Each policy is evaluated on its first accepted offer or the all-declined result. Replay tests run the actual deployed controller in both seats.

The training label for offer *i* is the final score following acceptance minus the final score after rejecting all offers. A timeout counts as half a win. The true terminal scores exist only in the training and evaluation harness. Neither the number of future offers nor their scores is available to the player.

## Training comparison

All three estimators have two shared warmup passes fitting the offer gain. They then optimize different targets on the same trajectories.

* **Myopic** fits that gain independently at each offer. It uses never accepting as its point of comparison.
* **Fitted** compares each offer with the realized gain at the next offer the current rule would accept, falling back to zero if there is none. The target is recomputed on each minibatch without differentiating through the later hard choice.
* **Direct** optimizes a differentiable stopping rule. With acceptance probability *pᵢ*, the probability of stopping at *i* is *pᵢ* times the product of the earlier rejection probabilities. The loss is the negative sum of these probabilities times the measured gains, with a small penalty for early certainty. No trajectory sampling is needed for this expectation. The implementation differentiates through every possible time. Deployment accepts on a strictly positive average logit difference across two fitted networks.

The starting point was [Becker, Cheridito and Jentzen, Deep optimal stopping](https://arxiv.org/abs/1804.05394), particularly the relaxed stopping decision in section 2. Relay shares parameters across decisions and trains on the realized outcome of a complete game after handoff. Public observations leave part of the game hidden. There is no guarantee that the learned rule is optimal.

The four architectures share a 32-unit residual network on scalar features. Objects adds two heads of masked object attention. Memory adds a GRU. Both uses object attention and a GRU together. The scalar control has neither. Each method uses the same two seeds, minibatch schedule and number of epochs within an architecture. There are 24 fits. The same trajectories are counted only once.

## Eight changed pilots

This [development comparison](http://127.0.0.1:8765/studies.html?study=relaydev) leaves little room to improve on Rapid. Eight opponents faced four conditions with four fresh layouts per cell and both seats. Pilot is the speed-five Variable control. Rapid is the playable Rapid 5 policy. Delay accepts the first offer from tick 300. Draws at 1,500 ticks earn half a point.

| Choice | W / L / D | Score | Change from Rapid in points, paired 95% interval |
| --- | ---: | ---: | ---: |
| Pilot | 226 / 2 / 28 | 93.75% | −4.88 [−6.45, −3.32] |
| Rapid | 252 / 3 / 1 | 98.63% | Reference |
| Delay | 251 / 3 / 2 | 98.44% | −0.20 [−0.59, 0.00] |
| Myopic, both | 249 / 4 / 3 | 97.85% | −0.78 [−1.76, 0.00] |
| Fitted, both | 246 / 4 / 6 | 97.27% | −1.37 [−2.34, −0.39] |
| Direct, both | 248 / 4 / 4 | 97.66% | −0.98 [−1.95, −0.20] |
| Direct, scalar | 251 / 3 / 2 | 98.44% | −0.20 [−0.59, 0.00] |
| Direct, objects | 249 / 4 / 3 | 97.85% | −0.78 [−1.76, 0.00] |
| Direct, memory | 249 / 3 / 4 | 98.05% | −0.59 [−1.17, 0.00] |

The best possible selection **with hindsight** is 253.5 of 256 points, one point above Rapid. This upper bound uses outcomes unavailable during play. Direct with both components declined every offer in 111 games, including 75 with no offer. It accepted the first offer 107 times, and accepted later in 38 games. The scalar model had the highest score among twelve learned rules, tied with a simple delay. Intervals use 4,000 paired resamples within opponent and condition and keep the two seats together. They describe this particular small sample and exclude selection and training variance.

The training set has 971 games and 691,758 ticks from 256 seat openings. Its 715 offers span 191 active openings. In 81 of them a different handoff time changed the outcome. The development collection has 935 games and 649,721 ticks. It contains 679 offers across 181 active openings with 38 outcome-changing groups. A separate 23-game fixture verifies both early and delayed choices. The largest export difference across 1,512 PyTorch checks was below 0.00000018, with no change to the decision sign.

On 4,686 identical delivered frames across 16 streams, the median CPU per frame over five passes was 67.70 µs for Pilot, 76.94 for Rapid, 74.64 for scalar Direct, 84.50 for objects, 77.64 for memory and 74.54 for both. The 95th percentile wall time for both was 161.25 µs. The streams come from Pilot and include periods without offers. Treat small speed differences as machine-dependent.

## Four high-risk Penta Shot matchups

On the [Penta Shot rematch](http://127.0.0.1:8765/studies.html?study=relayrisk) the pilot, Rapid and Direct all scored **87.70%**. Their styles differed considerably. The pilot went 195/2/59 in wins, losses and draws. Rapid went 222/29/5. Direct went 223/30/3, reversing seven Rapid wins into losses and six losses into wins. Direct's paired difference from Rapid was 0.00 points [−2.54, +2.54]. No learned rule beat Rapid on this sample.

This panel repeated the two builds crossed with two pilots from the [Penta Shot investigation](../sundial/README.md#separating-penta-shot-builds-and-steering). It used eight new starts per setting in both seats, with the same 24 fitted models as before. In 85 of 256 games a change in timing altered the outcome. A selector that knew every future result could earn 254.5 points, 30 more than Rapid. The 858 offers cost 1,114 simulations and 845,880 ticks. The gap between the attainable score in hindsight and actual predictions motivates testing more diverse training paths.

```sh
node season7/relay/recipe.js run risk
node season7/relay/evaluate.js save risk
node season7/relay/contrast.js risk
```

## Run from the project directory

After [setup](../../README.md#setup), inspect the stored checkpoints with Node alone.

```sh
node season7/relay/archive.js verify pilot
node season7/relay/contrast.js dev
node --test --test-concurrency=1 test/relay.test.js
```

For a full retrain use a clean results directory and a Python environment with NumPy and CPU PyTorch. Use one worker for the commands below. Each additional architecture reuses the original collection.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python3 -B season7/relay/test_fit.py
node season7/relay/recipe.js run pilot
node season7/relay/data.js pilot
for variant in both mlp attention gru; do
  python3 -B season7/relay/fit.py pilot --variant "$variant" --count 2
  node season7/relay/archive.js export pilot "$variant" 2
done
node season7/relay/recipe.js run dev
node season7/relay/evaluate.js save dev
node season7/relay/contrast.js dev
node season7/relay/cost.js
```

The training manifest includes hashes of the private shards and runtime counters. Regenerate it after fresh collection. A larger speed-five schedule uses `node season7/relay/recipe.js run train 0 20` and then replaces `pilot` with `train` in the fit commands. Use `fast` for speed seven. To inspect a [cloud package](../cloud/README.md) without allocating resources, run `node season7/relay/recipe.js pack train 0 5 184` and `python3 -B season7/cloud/launch.py plan184.json --check`. The remaining 15 shards use offsets 5, 10 and 15 and fresh plan numbers.
