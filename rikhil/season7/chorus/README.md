# Chorus · learning which pilot to follow

Chorus takes one decision after 65 frames. It chooses a frozen Spread Shot tactic using a GRU trained on paired game outcomes. Each candidate uses Summit's exact build and the same running Summit controller. Choosing Summit leaves every command unchanged. A new match starts with fresh state.

## Local pilot

**Keep Helm as the fixed reference.** It led both training and validation. The [saved Chorus student](local.json) scored 50.93% on 54 fresh games per entrant against Helm's 62.04%. The difference was −11.11 percentage points with a paired 95% interval of −23.15 to +0.93. Against the unmodified Summit it gained 1.85 points [−11.11, +14.81]. These estimates come from only 27 independent starts. Each rival had one start per mode, played from both seats. The bootstrap samples starts within mode, so the rival mix can vary across resamples.

| Entrant | Wins | Losses | Draws | Score | Held-out score | Mean µs | p95 µs |
|---|---:|---:|---:|---:|---:|---:|---:|
| Summit | 10 | 11 | 33 | 49.07% | 52.78% | 18.73 | 14.04 |
| Duelist over Summit | 19 | 14 | 21 | 54.63% | 58.33% | 36.85 | 34.42 |
| Shadow over Summit | 17 | 16 | 21 | 50.93% | 55.56% | 27.40 | 30.46 |
| Helm | 25 | 12 | 17 | 62.04% | 58.33% | 62.21 | 77.83 |
| Surge over Summit | 19 | 14 | 21 | 54.63% | 58.33% | 34.39 | 33.54 |
| Chorus | 17 | 16 | 21 | 50.93% | 44.44% | 41.43 | 60.92 |
| Unbiased | 17 | 18 | 19 | 49.07% | 47.22% | 44.73 | 69.54 |
| LastFrame | 19 | 15 | 20 | 53.70% | 52.78% | 33.75 | 59.83 |

Chorus chose Helm 22 times, Shadow 14, Surge eight, Summit seven and Duelist three. It changed 15,609 of 62,022 delivered commands (25.17%) and ran 486 network steps. The GRU's score relative to LastFrame was −2.78 points [−11.11, +5.56]. The Helm preference gained 1.85 points [−1.85, +5.56] relative to the GRU without the preference. Neither comparison resolved a clear advantage. Timing used 18,000 calls per entrant. Chorus's median call took 12.50 µs. Occasional long pauses during measurement can push mean wall time above the 95th percentile.

Training used 360 games, 447,779 ticks and 204.66 seconds on two workers. Of 72 paired prefixes, 57 produced differing outcomes. Helm scored 63.89% during training. Choosing the winner after seeing all outcomes would have scored 83.33%, a hindsight benchmark that uses information unavailable at decision time. The largest absolute discrepancy between JavaScript and PyTorch logits was below 0.00000012. Validation played 432 more games, 502,642 ticks in 149.18 seconds. The [archive](results.json) includes both ablation networks and all validation outcomes. The tests check the archived model digest and reconstruct the complete scorecard.

## What the decision can see

The [encoder](index.js) consumes only local camera positions, visible entities, elapsed ticks and the public map size. Every eight frames it emits 40 values for the recurrent network, giving nine snapshots through tick 64. Inputs cover velocity, lateral motion, fan shape, lane pressure, discrepancies from the predicted opposing fan and proximity to walls. No seed, opponent identifier, seat, mode, result, HP, damage history or pilot command is passed to the learned selector. The shared optical tracker receives a constant in place of health. The frozen pilots keep their usual access to visible own health.

Each specialist follows the camera from frame zero. Before the choice, all specialists receive one common Summit command per frame. A dropped opening frame locks the choice to Summit. Repeated frames reuse the last command. The selected specialist keeps its accumulated state. The others stop running. The training and scoring harnesses verify equality of all opening commands and features across branches. Scored students must also reproduce the result, timeout status and game length of their selected teacher.

| Action | What runs after the choice |
|---|---|
| Summit | Frozen pilot with no intervention |
| Duelist | Learned Duelist rules over Summit, also called Ridge |
| Shadow | Duelist rules with the optical confirmation check over Summit |
| Helm | Unmodified Helm, including its 70-tick warm-up |
| Surge | Fixed Surge tactic over Summit |

The three Duelist-family branches have an 80-tick warm-up and wait for 24 confirmed observations. Entrants such as Duelist and Surge on the **opposing** side use their original saved models. Every branch plays to knockout or 1,500 ticks. A win scores 1, a draw 0.5, a loss 0. Only terminal outcomes supply the labels.

## Fit and comparisons

For each start and seat the five teachers play the same opponent. Let `u` be the five final point values plus a prespecified 0.04 preference on Helm, motivated by its earlier mirror performance. The soft target for teacher `i` is `(1 + 0.8 × (u[i] − mean(u))) / 5`. This gives equal weight to tied outcomes before the preference. A linear transformation keeps the expected target gap proportional to the paired score gap. Neither the preference nor any other shaping affects reported scores.

The [PyTorch fit](train.py) reuses the [memory network](../memory/model.py) with width 16 and zero initial output bias. It trains for 24 epochs on CPU with AdamW, a learning rate of 0.006 and batches of 128. Cross-entropy uses only the first five logits at the last snapshot. The critic stays zero. JavaScript checks every logit at all nine steps on up to 16 training prefixes against PyTorch. The exported actor needs only JavaScript.

- **Chorus** uses the GRU with the Helm preference.
- **Unbiased** uses the same GRU, initialization, order and optimizer with the preference set to zero. The name denotes only that ablation.
- **LastFrame** replaces the GRU with the residual MLP, retaining the Helm preference. The last snapshot still contains historical statistics from the optical tracker.
- The strongest fixed teacher is selected by training points before validation. The best teacher chosen after seeing validation scores is reported separately. The no-op is Summit.

The training roster contains Kestrel, Cover, Sparrow, Duelist, Helm and Echo. Validation adds Breach, Pulse and Surge, which share some mechanisms with training opponents. All opponents are Spread Shot. The experiment does not establish transfer to other tank classes. Score differences use 4,000 bootstrap draws of matched starts within mode, keeping seats and repeated opponents together. They condition on one fit and do not adjust for multiple comparisons.

## Reproduce the local pilot

From `rikhil/`, install the simulator and use a Python environment with PyTorch. Results are written to **new** files so existing experiments remain intact. Both simulation commands default to two workers. The independent layout uses a separate fresh start for each rival in each mode. Without that flag the same start is shared by all nine rivals.

```sh
node season7/chorus/arena.js runs/s7/chorus-pilot.jsonl 930010000 36 1500
runs/s7/torch-env/bin/python -B season7/chorus/train.py runs/s7/chorus-pilot.jsonl runs/s7/chorus-fit.json
node season7/chorus/arena.js runs/s7/chorus-eval.jsonl 930100000 3 1500 runs/s7/chorus-fit.json --independent
node season7/chorus/report.js runs/s7/chorus-fit.json runs/s7/chorus-eval.jsonl runs/s7/chorus-results.json runs/s7/chorus-local.json
node --test test/chorus.test.js
```

The results archive stores each teacher game as `[result, ticks, timeout]`. Student entries append `[choice, changed commands, delivered frames, network calls]`. Ordering follows the [schedule](recipe.js). Timing uses six additional traces of up to 600 frames against the training roster starting at seed 939900000, two warm-up passes and five measured passes on the same frames. Measurements include the pilot and exclude actor construction and simulation. The change rate uses the actual scored games and compares movement, aim and fire with the frozen command on that same frame.
