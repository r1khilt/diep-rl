# Gust · learning when to change course

On irregular camera feeds, an eleven-action recurrent Double Q controller improved on Windrose by **10.59 score points**. A single timing rule called Align did better. A successful residual policy needs to clear that stronger benchmark.

## Frozen pilot comparison

Each row uses 144 new starts, two seats per start and 12 mutated opponents under four delivery patterns. Two patterns were absent from training. A win earns one point, a draw half and a loss zero. Intervals resample starts within opponent and setting with seats kept together. They describe this fixed panel of simulator policies. A timeout at 1,500 ticks counts as a draw regardless of health.

| Policy | W / L / D | Score | Change from Align in percentage points with 95% interval |
|---|---:|---:|---:|
| Windrose | 193 / 87 / 8 | 68.40% | −15.97 [−19.97, −11.98] |
| Monte Carlo | 206 / 75 / 7 | 72.74% | −11.63 [−15.28, −8.16] |
| Double Q with traces | 225 / 58 / 5 | 78.99% | −5.38 [−9.38, −1.56] |
| Double Q, larger margin | 193 / 87 / 8 | 68.40% | −15.97 [−19.97, −11.98] |
| Align | 240 / 42 / 6 | 84.38% | Reference |

[Inspect every result](http://127.0.0.1:8765/studies.html) by selecting Gust. The policy called Pilot on this page is Windrose. The paired comparison with Windrose puts the Double Q improvement at [6.94, 14.06] points. Multiple settings were explored and the intervals are unadjusted. No conclusion about human or public-server play follows.

## Training and deployment

The collector ran 2,280 games and logged 9,484 decisions. For each eligible seat it replayed a frozen pilot and three exploratory trajectories. Each shared exactly the same camera history and potential up to the first choice. There were 568 active groups, 308 of which contained different terminal outcomes. Eight additional seat starts never reached a choice and required only the pilot. Each exploratory trajectory starts with a distinct option, then has a 25% chance of returning to the pilot at the next choice.

Every policy keeps the underlying controller running. The first intervention requires at least three gaps, two full-rate observations and one gap of at least three ticks, along with a recent target and a firing command. Decisions are separated by at least 56 observed game ticks. Align corrects the estimated fan orientation using the delivery history. Other choices include retaining the original control, anticipating a different motion, changing movement or changing both controls.

The network receives 40 scalar features including the previous choice. Two attention heads read up to 16 tracked objects, masking padding and allowing an empty view. The result is added to the main stream. A residual feed-forward layer and a 32-unit GRU produce a value and eleven advantages. At inference, averaging two seeds and comparing the leading advantage to a fallback suffices. Each duel starts with fresh memory. Nothing passes the opponent name, transport configuration or hidden match state to the learner at inference.

Training uses the terminal result in [−1, 1] and changes in a potential equal to 0.45 times the difference of normalized remaining health. The trainer sets the final potential to zero. Total shaped reward from a decision is the outcome minus that decision's potential. Health of the opponent is used only inside the reward calculation. Both estimators train for twelve epochs, with identical initializations, grouped minibatches and the same three Monte Carlo warmup epochs. Thereafter Double Q selects actions with the live network and evaluates them with a copy taken at the epoch boundary. A 0.7 trace continues only across sampled greedy actions. Bootstrap estimates are clipped to the terminal score range after undoing the potential shift. Both losses add a conservative log-sum-exp penalty and a paired first-decision error. This is a small offline estimator with partial action coverage. The comparison measures the entire training rule.

The archive checks both seeds, same warmup, schedule hashes, counts, valid weights, and 216 frame-by-frame comparisons with PyTorch. The largest absolute export error was below 0.0000002 and every greedy action matched.

## Replay

Run from `rikhil/` with the [project setup](../../README.md#setup). Inspect the portable weights and outcomes with Node alone.

```sh
node season7/gust/archive.js verify pilot
node season7/gust/archive.js report pilot pilot
node --test --test-concurrency=1 test/gust.test.js test/compass-field.test.js
```

To fit from scratch, use a fresh checkout with NumPy and PyTorch installed. The recorded fit used PyTorch 2.15.0 on CPU. Local collection writes raw trajectories below `runs/s7/`. The manifest hashes file bytes including runtime counters, so a repeat will have a different manifest hash. Fit into the new manifest. Keep the archival copies in place for comparisons.

```sh
export S4_MAX_WORKERS=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/gust/recipe.js pilot
node season7/gust/shard.js gust-pilot-0 runs/s7/gust-pilot-0-in.json
python3 -B season7/gust/test_fit.py
python3 -B season7/gust/fit.py pilot --count 2
node season7/gust/panel.js run pilot pilot 2
```

In a disposable checkout, `node season7/gust/archive.js export pilot both 2` and `node season7/gust/archive.js save pilot pilot` replace the published copies. To compare architecture choices on one training collection, select `--variant mlp`, `--variant attention`, `--variant gru` or `--variant both` during fitting. The `train` recipe also allows initial deferral on exploratory branches and adds two training settings. The larger comparison includes residuals with Align as fallback.

## Research references

- [Double Q learning with deep networks](https://arxiv.org/abs/1509.06461) separates action choice from evaluation.
- [Safe and Efficient Off-Policy Reinforcement Learning](https://arxiv.org/abs/1606.02647) derives Retrace. A deterministic greedy target makes its clipped importance coefficient binary on the sampled action.
- [Dueling Network Architectures](https://arxiv.org/abs/1511.06581) separates value from centered advantages.
- [Conservative Q-Learning](https://arxiv.org/abs/2006.04779) motivates the penalty for high action values away from observed choices.
- [Deep Recurrent Q-Learning](https://arxiv.org/abs/1507.06527) motivates maintaining state across incomplete observations.

## Independent 48-class test of Align

An additional 6,720 starts covered the full fixed roster under all 14 settings. Windrose scored 92.95% with 12,349 wins, 804 losses and 287 draws. Align scored **94.01%** with 12,508 wins, 677 losses and 255 draws. The paired gain was 1.06 percentage points [0.83, 1.31]. The learner was excluded from this test. Only the faster fixed correction and the frozen pilot played.

| Delivery | Change in points | Paired 95% interval |
|---|---:|---:|
| Burst losses and jitter | +5.5 | [3.3, 7.7] |
| Jitter | +4.5 | [2.7, 6.3] |
| Independent drops | +2.6 | [1.3, 3.9] |
| Uneven delivery | +2.2 | [1.1, 3.3] |
| Short delay | +0.2 | [−0.9, 1.2] |

All 8,640 regular delivery games per player had identical outcomes, health and duration. The aggregate hides regressions, including a 1.1-point drop on the single Spread Shot opponent. The five changes above are exploratory breakdowns. The data support using this correction as the default comparison for the next learner.

On a different roster with one opponent per class, the five irregular settings produced 3,840 games per controller. Align finished 3,708 / 104 / 28 against Windrose's 3,589 / 194 / 57. The score rose from 94.21% to 96.93%, a gain of 2.72 points [2.10, 3.33]. The Spread Shot subgroup lost 3.1 points, reinforcing the need to test a handoff to the existing mirror specialist.

On 36 more mutated opponents, each of four controllers played 2,160 games. Windrose scored 88.36%. Align reached 94.28% [+4.86, +7.06 points relative to Windrose], Cushion reached 93.22% [+3.63, +6.04] and the longer anticipation in Lead scored 86.78% [−2.96, −0.16].

Run `node season7/gust/field.js show` to see the schedule or `node season7/gust/field.js run fresh` to repeat the panel locally in a fresh checkout. To attach the fixed correction to a new actor, set `gust: {stride: 56, constant: 1}` on a copy of the Windrose weights and pass the resulting object to `createAgent`.

## Scaled comparison

The second collection used 72,618 simulated games, 20,693,484 ticks and 282,303 decisions across twelve shards. Of 18,062 groups that reached a choice, 9,275 contained different outcomes. The 18 target classes each provided four rivals for training. Each class contributed one changed rival for the following development comparison. There are four irregular delivery settings and five fresh starts in both seats for every rival and setting.

| Controller | Wins | Losses | Draws | Score | Difference from Align in points |
|---|---:|---:|---:|---:|---:|
| Windrose | 554 | 159 | 7 | 77.43% | −5.76 [−7.99, −3.54] |
| Align | 594 | 116 | 10 | 83.19% | Reference |
| MC | 555 | 159 | 6 | 77.50% | −5.69 [−7.99, −3.47] |
| Double Q | 580 | 137 | 3 | 80.76% | −2.43 [−4.65, −0.14] |
| Cautious | 553 | 160 | 7 | 77.29% | −5.90 [−8.13, −3.75] |
| Residual | 589 | 124 | 7 | 82.29% | −0.90 [−2.22, +0.56] |
| Residual MC | 557 | 157 | 6 | 77.78% | −5.42 [−7.57, −3.26] |
| Greedy | 595 | 121 | 4 | 82.92% | −0.28 [−2.50, +1.94] |

All learned arms in this [development comparison](eval-train-dev.json) use [attention and a GRU](train-both.json). The basic threshold is 0.045 over the pilot. Cautious uses 0.16 and Greedy uses zero. Residual keeps Align unless the action advantage exceeds Align by 0.045. The best learned score is 5.49 points ahead of Windrose [2.99, 7.99]. It remains statistically tied with Align. The 95% intervals resample 360 starts with both seats paired. They exclude model selection and retraining uncertainty.

### Network cost and controls

We trained a [feed-forward network](train-mlp.json), [attention](train-attention.json), [GRU](train-gru.json) and [both components](train-both.json) for nine epochs each, reusing all simulator data. Each design has two independent fits for each target. All four archives pass 244 frame-by-frame Python to JavaScript comparisons per design. The largest absolute error across the designs is less than 0.0000004.

The [timing file](cost.json) uses the same 8,398 delivered frames in seven passes for each complete controller. CPU time includes the pilot. An additional test replays the same 100 choices across 18 observation sequences, resetting memory every sequence, with 48 repetitions in each of nine passes. This isolates the two-network inference call. Values are median CPU microseconds on the machine used here.

| Double Q design | Full controller per frame | Ensemble per decision |
|---|---:|---:|
| Windrose | 51.07 | — |
| Align | 56.10 | — |
| Feed-forward | 56.09 | 6.68 |
| Entity attention | 55.78 | 30.20 |
| GRU | 57.12 | 18.65 |
| Attention and GRU | 57.39 | 40.46 |

Most frames do not request a decision. Tiny differences in complete controller time include run-to-run noise. The cost comparison holds the observed frames fixed. It cannot tell which controller wins more often.

### Reproduce the scaled run

These commands work from a fresh disposable checkout with the same dependencies as the pilot. The first two only check the portable results. The rest regenerate the training collection and replace the exported development files in that checkout.

```sh
node season7/gust/study.js report train dev
node --test --test-concurrency=1 test/gust.test.js
export S4_MAX_WORKERS=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1
node season7/gust/recipe.js train
for i in $(seq 0 11)
do
  node season7/gust/shard.js "gust-train-$i" "runs/s7/gust-train-$i-in.json" || exit 1
done
for variant in mlp attention gru both
do
  python3 -B season7/gust/fit.py train --count 2 --variant "$variant" || exit 1
  node season7/gust/archive.js export train "$variant" 2 || exit 1
done
node season7/gust/study.js run train dev
node season7/gust/cost.js
```

## Against other Spread Shot pilots

On [nine opposing Spread Shot policies](http://127.0.0.1:8765/studies.html?study=alignmirrors) and five irregular settings, Align scored 54.35% against 64.35% for Windrose across 1,080 games each. The paired difference was −10.00 points [−13.10, −6.99]. Align had 104 fewer wins and 112 more losses. This independently reproduces the failure that led to [Haven's fan check](../sirocco/README.md). Reproduce with `S4_MAX_WORKERS=2 node season7/gust/field.js run mirrors`.

## Four follow-up comparisons

The 124,416 additional simulations below separate the value of the learning target from the value of the network. All scores give half credit for a draw. Every row uses fresh starts and new opposing policies. The two seats stay together in 4,000 bootstrap samples within each opponent and setting. The paired 95% intervals in the final column are in percentage points. They describe uncertainty over starts on these rosters, with no correction for repeated comparisons.

| Opponents and timing | Games per arm | Windrose | Align | Double Q | Residual | Residual minus Align |
|---|---:|---:|---:|---:|---:|---:|
| [36 pilots, eight settings](eval-train-verify.json) | 4,608 | 77.91% | 84.52% | 83.18% | 84.93% | +0.41 [−0.10, +0.90] |
| [Four unfamiliar settings](eval-train-shift.json) | 2,304 | 84.77% | 89.84% | 88.37% | 90.08% | +0.24 [−0.37, +0.85] |
| [Eight unfamiliar classes](eval-train-other.json) | 2,880 | 94.83% | 98.19% | 97.31% | 98.18% | −0.02 [−0.24, +0.19] |

The plain Double Q controller fell behind Align in all three comparisons. Giving the network the option to retain Align recovered much of that gap. In the largest comparison, Residual won 43 more times, lost five more times and drew 48 fewer games than Align. The remaining difference is small enough that the timing rule stays in the generalist.

On [36 further opponents](eval-train-anatomy.json), each architecture used the same data, two fits per target, identical score thresholds and an Align fallback. Each played 4,608 games per target. Align scored **87.33%**, and Windrose scored 81.63%.

| Architecture | Monte Carlo | Double Q | Double Q minus Monte Carlo |
|---|---:|---:|---:|
| Feed-forward | 84.17% | 87.20% | +3.03 [2.07, 3.96] |
| Entity attention | 84.48% | 87.38% | +2.90 [1.96, 3.83] |
| GRU | 84.27% | 87.26% | +3.00 [2.05, 3.94] |
| Entity attention and GRU | 83.85% | 87.13% | +3.28 [2.32, 4.28] |

Changing the learning target mattered across all four designs. Combining attention and memory had an estimated effect of −0.07 points [−0.60, +0.45] versus feed-forward Double Q. The fastest decision network remains competitive here.

Recompute the four comparisons with `node season7/gust/study.js report train verify shift other anatomy`. To replay all games in a separate checkout with the archived weights, replace `report` with `run`. Use the [study viewer](http://127.0.0.1:8765/studies.html?study=gustanatomy) to compare any two arms.
