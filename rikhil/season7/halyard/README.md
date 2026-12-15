# Halyard

Can a learned mixture of earlier layers improve tactical decisions beyond
ordinary skips or the current GRU? This test reuses the
[Sextant counterfactual rollouts](../sextant/README.md). It changes the
network that selects an option once. The full pilot continues to run.
The network sees only observed frames up to that decision.

## Model

There are three separate attention operations.

1. A query from the 18 camera and movement features weights up to ten visible
   objects within each frame. The resulting 24-dimensional vector combines
   with the scalar projection. With no visible objects the update is zero.
2. Four blocks each apply three-head self-attention over the last eight
   delivered frames followed by a 48-unit SiLU sublayer. All frames in the
   prefix have already arrived. The model predicts only at its right edge.
   Earlier frames can attend to later frames within that prefix. Padding
   contributes no keys, and frame positions are right-aligned.
3. The depth arm implements the full-history mixing idea in
   [Attention Residuals](https://arxiv.org/abs/2603.15031).
   After each of eight sublayers, an independent trainable query scores
   RMS-normalized keys from the stem and every sublayer output so far.
   Softmax weights combine the original unnormalized vectors separately
   at each time position. The uniform control fixes every query to zero.
   The conventional control instead adds each output to the previous state.

Ordinary skips and uniform mixing can be very close in this pre-normalized
network. Normalizing an average or a sum cancels their relative scale up
to the RMS epsilon. The tests check the zero-query identity on identical
weights. The uniform control and ordinary skips were also trained separately.

Each model predicts seven centered terminal scores by regression on all
available continuations. This is a full-information, one-decision learning
problem. PPO and backpropagation through the simulator are unnecessary here.
The GRU is the [earlier scaled model](../sextant/scale.json). It shares
the examples, initialization seeds, number of passes and batch size. Its
optimizer schedule and parameter count differ. The three transformer arms
share the optimizer, initial weights and batch order. Each uses AdamW for
18 epochs, a cosine-decayed rate starting at 0.0025 and 256 examples per
batch. The three fitted networks per arm vote by averaging the predicted
advantages. All 22,790 eligible training examples enter the loss, including
ties. No training uses the remaining 1,402 nondecisions.

## Development results

On 1,792 paired starts across 28 changed policies and eight conditions,
all 3,584 deployed choices per arm agreed with the exported PyTorch choices.
The 56 nondecisions keep the pilot. Draws earn half a point.

| Selector | Wins | Losses | Draws | Score | CPU µs | p95 wall µs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GRU | 3,267 | 279 | 38 | 91.69% | 293 | 422 |
| Ordinary skips | 3,262 | 278 | 44 | 91.63% | 1,278 | 1,600 |
| Uniform mixing | 3,262 | 278 | 44 | 91.63% | 1,363 | 1,696 |
| Learned depth mixing | 3,270 | 275 | 39 | 91.78% | 1,442 | 1,795 |

Learned depth mixing changed 1,369 choices against the GRU but gained
only 3½ points in total. The mean gain of 0.10 percentage points had
a paired 95% interval of −0.43 to +0.64. Against ordinary skips the gain
was 0.15 points [−0.25, +0.57]. Neither comparison establishes an advantage.
Intervals use 4,000 bootstrap samples of starts within fixed opponent and
condition, keeping both seats together. They exclude training-seed uncertainty.

[Timing](latency.json) used all 3,528 actionable histories with a warm-up
and seven passes in rotating order on the same CPU. The median pass CPU
cost for depth mixing was about 4.9 times the GRU's. This is paid once per
eligible duel. Individual wall times exclude model loading, feature
construction, the running pilot and simulation. No additional simulations
are attributed to fitting, replaying development labels or timing.

## Reproduction

From rikhil, regenerate the two datasets following the
[scaled study](../sextant/README.md#reproduce-the-larger-run) up to and
including the data.js command. The training scripts require NumPy and
CPU PyTorch. The committed results used PyTorch 2.15.0. Existing per-seed
snapshots are reused only after checking the entire training configuration
and the script and data hashes. Use a clean checkout for a fresh fit.

```sh
for mode in skip uniform depth
do
  python3 -B season7/halyard/fit.py "$mode"
done
node season7/halyard/freeze.js export
node season7/halyard/latency.js
```

Verification of the existing archive needs only the normal project setup.

```sh
node season7/halyard/freeze.js
node season7/halyard/recipe.js show
S4_MAX_WORKERS=1 node season7/halyard/recipe.js run smoke
node --test test/halyard.test.js
```

The independent panels use the same Orrery pilot, the same offset guard,
a 1,500-tick cap, new opponent variants, and both seats in every arm.
Main tests all four policies on the original eight conditions. Shift uses
the six other conditions. Repeat includes the original Orrery weights as a
further baseline. The smoke panel checks deployment only. The panel command
accepts run with a panel name for local execution, or pack with an unused
plan number and panel name for [offline cloud packaging](../cloud/README.md).

## Independent main panel

On [17,920 new simulations](main.json) each selector played the same
2,240 starts, both seats and 28 modified rivals in eight settings.
This test measured complete duels with the offset guard enabled.
The [interactive comparison](http://127.0.0.1:8765/series7.html#depth)
separates it from the development scores.

| Selector | Wins | Losses | Draws | Score | Depth minus selector, pp [95%] |
| --- | ---: | ---: | ---: | ---: | ---: |
| GRU | 4,228 | 222 | 30 | 94.71% | −0.06 [−0.37, 0.25] |
| Ordinary skips | 4,231 | 223 | 26 | 94.73% | −0.08 [−0.35, 0.18] |
| Uniform mixing | 4,231 | 223 | 26 | 94.73% | −0.08 [−0.35, 0.18] |
| Learned depth mixing | 4,225 | 224 | 31 | 94.65% | Reference |

Depth mixing changed 67 outcomes relative to the GRU. The small advantage
on development did not repeat. Keeping the GRU saves about 1.15 ms of
CPU time on the single tactical decision. Resampling both seats together
within each rival and setting measures uncertainty over starts only.

```sh
S4_MAX_WORKERS=1 node season7/halyard/recipe.js run main
node season7/halyard/report.js main
```

## New conditions and opponents

We tested the same frozen models on [six other settings](shift.json), then on [42 changed opponents](repeat.json) across all 14 settings. Each paired interval compares Depth with the GRU within a single experiment. The GRU remains our choice for this selector.

| Test | Games per controller | Depth W / L / D | GRU W / L / D | Depth | GRU | Difference in points |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| New settings | 5,040 | 4,791 / 182 / 67 | 4,784 / 188 / 68 | 95.72% | 95.60% | +0.13 [−0.20, +0.45] |
| New opponents | 11,760 | 11,163 / 438 / 159 | 11,175 / 423 / 162 | 95.60% | 95.71% | −0.11 [−0.33, +0.10] |

Inspect [the paired results](http://127.0.0.1:8765/studies.html?study=depthrepeat) by opponent, setting or seat. Run the following to reproduce both panels from a clean output directory.

```sh
S4_MAX_WORKERS=1 node season7/halyard/recipe.js run shift repeat
node season7/halyard/report.js main shift repeat
node season7/studies.js
```
