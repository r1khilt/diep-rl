# Venture

A full-rate movement policy trained on terminal duel outcomes. The frozen Intercept controller still computes every command. Venture can replace only its movement keys. Firing and aim stay exactly as supplied by Intercept, including the learned forecast. New training uses neither a prediction loss nor a damage bonus.

## Decisions

At every tracked tick from 64 onward with the rival 175–730 camera pixels away, project visible lanes using the same collision model as Intercept. Independently score nine legal key combinations for two movement alternatives. Press closes toward a gap of 275 and Sweep turns laterally toward a wider gap. A candidate is vetoed if its projected risk exceeds the frozen command by over 0.09. Both movement scores penalize increased wall exposure and credit agreement with Intercept. Collapse duplicate proposals, always retaining the original action. For a fixed controller, a masked proposal falls back to Intercept.

When an alternative survives, a three-way categorical policy selects Keep, Press or Sweep. Keep has logit zero. Each alternative has seven coefficients for the bias, range, closing speed, own and opponent lateral speeds, incoming pressure and the original command's forward projection. The features are clipped, quantized and symmetric under lateral reflection. No opponent name, seat, score, health, simulator mode, seed or hidden state enters the movement policy. Loss of recognition returns control to Intercept immediately. A skipped delivery disables further overrides. Repeat calls on the same tick reuse the action.

## Learning

Every starting position runs both seats. Each seat runs one unchanged control and two independently sampled trajectories from the current policy. Exploration uses separate random streams. The first viable action set, features and decision tick must match in all three branches. If a trajectory never changes a command it must match the control's terminal result, HP, damage and duration.

The reward is 1 for a win, 0.5 for a draw and 0 for a loss. The advantage for a sampled trajectory is its own score minus the mean of its sibling and the unchanged control. Both comparison scores are independent of that trajectory's random draws conditional on the start and seat. The update uses REINFORCE with the sum of log-probability derivatives over **every** decision in the sampled trajectory. An exponential moving average of gradients is scaled by a damped diagonal Fisher estimate. The step size uses a decaying target for the quadratic approximation to policy divergence. Coefficients are bounded and shrink slightly toward their initial values. The exact formulas are in `learn.js`.

At evaluation, action selection is deterministic. The primary controller uses the running average of weights. Latest uses the final update directly. Press and Sweep use the same hard-coded movement proposals with no learning. All four face untouched Intercept on identical starts against the same rivals. Tests include a finite-difference gradient check, a Fisher identity, observation and reward leakage checks, a no-op trajectory comparison and hash and checkpoint validation.

## Local reproduction

Run from `rikhil/` with the simulator and modern Node. Training uses eight updates of 16 starts, up to 1,100 ticks. Evaluation uses two repeats of eight rivals and four modes, both seats, up to 1,500 ticks. Training rivals are Intercept, Orbitals, Current and SafeStill. NoAction, Response, Cover and Tidal enter only in fresh evaluation games. NoAction is the Orbitals model with the proposed action fixed to zero, so this holdout includes familiar model families. The Intercept family comprises Intercept, Orbitals, NoAction and Response.

```sh
export S4_MAX_WORKERS=3
node season7/venture/check.js
node season7/venture/train.js pilot
node season7/venture/evaluate.js pilot
node season7/venture/cost.js
node season7/venture/report.js
node --test --test-concurrency=1 test/venture.test.js
```

The runtime comparison replays identical Intercept camera streams into all actors. Timing excludes simulation and startup. The report replays all updates, checks game and tick totals, validates the complete matched schedule and recomputes each score. The exported actor is `local.json` and compact results are in `pilot.json`. Raw gradients and full match records remain in the ignored `work/` directory.

## Dedicated workers

Each full run uses 128 updates of 64 starts, both seats, three trajectories per seat, up to 1,500 ticks. This is 49,152 training games in 384-game batches. Run indices 0–63 have disjoint starting positions and exploration streams. Choose separate names and indices for independent runs. Reuse the same evaluation seed and repeat count across runs to enable paired aggregation. The example sets a time allowance for a single worker session. A time-limited session saves a partial result with `done:false` and leaves complete updates intact.

```sh
p=runs/s7
node season7/venture/config.js venture-full00 full 0
S4_DEDICATED=1 S4_MAX_WORKERS=14 S7_SECONDS=4050 node season7/venture/train.js venture-full00 "$p/venture-full00-in.json"
```

On the same machine the training command automatically resumes its existing output. For a different machine, create a single input containing the original configuration and the last retrieved checkpoint. The loader validates the configuration hash and replays the saved updates, including the moving averages. It rejects a corrupt or divergent history. If another move is necessary use the newest checkpoint and a fresh name. A completed checkpoint is safe to resubmit.

```sh
node season7/venture/resume.js venture-full00-r1 "$p/venture-full00-in.json" "$p/venture-full00.json"
S4_DEDICATED=1 S4_MAX_WORKERS=14 S7_SECONDS=4050 node season7/venture/train.js venture-full00-r1 "$p/venture-full00-r1-in.json"
```

Use the completed result as the second input for evaluation and reporting. Here the initial run finished without a move. This panel costs 5,120 games per trained policy, including the fixed controls and Latest.

```sh
node season7/venture/evaluate.js venture-check00 "$p/venture-full00-in.json" "$p/venture-full00.json" 1328500000 16 1500
S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/venture/evaluate.js venture-check00 "$p/venture-check00-in.json"
node season7/venture/report.js venture-summary00 "$p/venture-full00-in.json" "$p/venture-full00.json" "$p/venture-check00.json"
```

Combine independent runs only when their evaluation panels match. The aggregator rejects overlapping training seeds, overlapping random streams and differing fixed-control returns. It resamples whole starts within mode, using the same starts across all runs. `fixedRuns` keeps the observed training runs fixed. `resampledRuns` also resamples the training runs. With only a few independent runs these intervals are descriptive. Use the per-run differences and run-to-run spread alongside the mean.

```sh
node season7/venture/aggregate.js venture-pooled "$p/venture-summary00.json" "$p/venture-summary01.json" "$p/venture-summary02.json"
```

## Local evidence

Training completed 768 games and 757,162 ticks. The 512 stochastic trajectories made 106,471 movement choices, changing 56,986 commands. Of these trajectories, 296 had nonzero advantage. During collection the stochastic policies scored 54.39% versus 59.96% for the unchanged controls. These are training scores for a changing stochastic policy.

The separate 640-game comparison completed 785,193 ticks. The field contains 64 fresh starts and the Intercept family contains 32 of those. The paired 95% intervals below resample whole starts within mode 4,000 times, keeping both seats together. All scores count a draw as half a win.

| Controller | Field W/L/D | Field score | Family W/L/D | Family score |
| --- | ---: | ---: | ---: | ---: |
| Intercept | 64/21/43 | 66.80% | 17/16/31 | 50.78% |
| Press | 61/23/44 | 64.84% | 18/17/29 | 50.78% |
| Sweep | 40/13/75 | 60.55% | 8/10/46 | 48.44% |
| Latest | 55/17/56 | 64.84% | 17/14/33 | 52.34% |
| Venture | 54/20/54 | 63.28% | 21/16/27 | 53.91% |

Relative to Intercept, Venture lost 3.52 percentage points on the field (−11.33 to +4.30) and gained 3.13 points against the Intercept family (−7.81 to +14.06). The pilot establishes no improvement. Keep Intercept as the reference. The five-round camera replay gave a median CPU time of 62.9 microseconds per frame for Venture versus 55.0 for Intercept. The interrupted-run test reproduced an uninterrupted 48-game, 47,619-tick training run exactly apart from timing.

## Method references

- Ronald J. Williams (1992), [Simple statistical gradient-following algorithms for connectionist reinforcement learning](https://doi.org/10.1007/BF00992696). Venture uses a score-function gradient with a terminal reward.
- Arash Ahmadian and colleagues (2024), [Back to Basics](https://arxiv.org/abs/2402.14740). The leave-one-out baseline motivates using other trajectories in a group. Venture includes a deterministic frozen control alongside an independent stochastic sibling.
- Sham Kakade (2001), *A Natural Policy Gradient*, Advances in Neural Information Processing Systems 14. Venture uses a damped diagonal approximation to the Fisher metric and a step-size heuristic. It does not solve the full natural-gradient system.
