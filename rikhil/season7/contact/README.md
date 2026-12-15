# Contact

Contact tests whether **actual game outcomes** can improve the geometric aim policy in [Intercept](../intercept/README.md). It keeps the calibrated motion network and pilot frozen. It makes one choice at the first recognized full-rate launch from tick 96 onward. The selected change lasts at most 96 ticks. Missing recognition immediately returns control to Intercept. The window expires in game time even if the rival disappears.

| Choice | Effect on the learned forecast |
| --- | --- |
| Intercept | Preserve the exact pilot commands |
| Focus | Sharpen the probabilities and reduce defensive interception weight |
| Shelter | Keep the probabilities and increase the credit for blocking threats |
| Tails | Tilt alternating wing groups toward opposite parts of the predicted support |

All options preserve firing, movement and the original build. The value model uses 18 features including launch distance, visible velocity and pressure, walls, uncertainty, projected spread and the pilot's aim displacement. It never receives a rival name, simulator condition, engine state, seed or health label. It can infer map size through public camera geometry.

## Learning and controls

Each training start plays both seats, and each seat plays twice. The control uses untouched Intercept commands. The other game tries one of three uniformly sampled options, using a random stream separate from the simulator. At the intervention the collector verifies matching decision times and feature vectors. Inactive pairs must match on health, damage, result, duration and timeout. The target is the paired change in final game points, with a win worth 1, a draw 0.5 and a loss 0. There is no damage shaping. This is a one-decision contextual bandit.

Three ridge regressions estimate incremental action values relative to zero for leaving Intercept alone. Regularization is 14, reduced to 35% of that value on the intercept. A cluster sandwich estimate sums residual scores by start to keep both seats together. A small regularization floor prevents spuriously low estimated error along unsupported directions. The policy subtracts 0.65 estimated standard errors and requires at least 0.01 incremental points to switch. This is a heuristic uncertainty penalty. The Greedy comparison sets both penalties to zero. The Fixed comparison uses the highest mean observed incremental score among the three alternatives on training starts.

Every fifth block of 16 starts is reserved for offline policy evaluation. Each complete block has every combination of training opponent and scenario. For a proposed nonzero action with prediction q, the doubly robust estimator uses q plus three times the residual when the proposal matches the sampled action. Intercept always has zero incremental reward. The report includes the direct and inverse propensity estimates, match count and a paired bootstrap interval. With few matches, high variance is expected. Fresh simulation checks every proposed policy directly.

## Local reproduction

Run from `rikhil/` using the project simulator and Node 26.5.0.

```sh
node --test --test-concurrency=1 test/contact.test.js
node season7/contact/config.js smoke
S4_MAX_WORKERS=3 node season7/contact/shard.js contact-smoke runs/s7/contact-smoke-in.json 0 8
node season7/contact/config.js pilot
S4_MAX_WORKERS=3 node season7/contact/shard.js contact-pilot runs/s7/contact-pilot-in.json 0 160
node season7/contact/fit.js contact-fit runs/s7/contact-pilot-in.json runs/s7/contact-pilot.json
node season7/contact/evaluate.js contact-confirm runs/s7/contact-pilot-in.json runs/s7/contact-fit.json 1228000000 1
S4_MAX_WORKERS=3 node season7/contact/evaluate.js contact-confirm runs/s7/contact-confirm-in.json
node season7/contact/report.js local runs/s7/contact-pilot-in.json runs/s7/contact-fit.json runs/s7/contact-confirm.json
```

The smoke job checks collection only. The [pilot actor](local.json) embeds the frozen Intercept weights plus the new value estimates. The [report](pilot.json) records the actor hash and paired game returns. Order is repetition, condition, rival and seat. Matrix rows are Intercept wins, draws and losses. Columns are each comparison policy's wins, draws and losses.

## Larger jobs

The full recipe spans 24,576 starts × 2 seats × 2 arms = 98,304 training games at 1,500 ticks maximum. The coordinator embeds the training and evaluation policies in JSON. Generate the full configuration once and distribute disjoint shards. For example, a dedicated Linux worker can run

```sh
node season7/contact/config.js full
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/contact/shard.js contact-s00 runs/s7/contact-full-in.json 0 1024
```

For 24 shards use offsets 0, 1024, …, 23552 with names contact-s00 through contact-s23. The trainer accepts a contiguous prefix beginning at zero with at least 80 starts, and rejects gaps, duplicate starts or a mismatched recipe hash. The following example confirmation uses 32 starts per opponent-mode pair, 8,192 games total.

```sh
node season7/contact/fit.js contact-full-fit runs/s7/contact-full-in.json runs/s7/contact-s[0-9][0-9].json
node season7/contact/evaluate.js contact-full-check runs/s7/contact-full-in.json runs/s7/contact-full-fit.json 1228500000 32
S4_MAX_WORKERS=14 S4_DEDICATED=1 node season7/contact/evaluate.js contact-full-check runs/s7/contact-full-check-in.json
node season7/contact/report.js contact-summary runs/s7/contact-full-in.json runs/s7/contact-full-fit.json runs/s7/contact-full-check.json
```

Training opponents are SafeStill, Tidal, Cover and Duelist. Flow, Current, Shadow and Squall enter only in fresh comparisons. All eight are paired across standard, physics, arena and open. Each repetition uses 32 distinct starts and both seats. Evaluation checks exact agreement whenever the actor leaves every command unchanged. The 95% intervals use 4,000 bootstrap draws resampling starts within mode, preserving seats.

## Pilot results

The 640-game collection used 160 independent starts and 530,149 simulated ticks. Terminal results differed in 145 of 320 paired interventions. Of those 320 pairs, 256 fit the value model and 64 went to the offline check. Recorded average point differences on the fitting sample were −0.52 percentage points for Focus, +5.06 for Shelter and −11.97 for Tails. The offline estimate for the learned policy was −7.19 points with an interval from −18.58 to +3.01. Only 12 proposed switches matched the recorded action. The fixed Shelter estimate was +8.58 points with an interval from −3.18 to +22.04.

A separate confirmation used 32 fresh starts, both seats and four actors, for 256 games and 247,367 ticks. The four excluded opponents account for half the starts.

| Actor | Wins / losses / draws | Points | Change vs Intercept, 95% interval | Excluded rivals |
| --- | --- | ---: | ---: | ---: |
| Intercept | 44 / 10 / 10 | 76.56% | Reference | 73.44% |
| Fixed Shelter | 50 / 5 / 9 | 85.16% | +8.59 [−2.34, +19.53] | 89.06% |
| Contact | 42 / 11 / 11 | 74.22% | −2.34 [−10.16, +5.47] | 75.00% |
| Greedy | 47 / 6 / 11 | 82.03% | +5.47 [−5.47, +16.41] | 85.94% |

Contact stayed with Intercept in 30 games, chose Focus in 10 and Shelter in 24. It finished 10.94 points below fixed Shelter with an interval from −21.09 to −1.56. Fixed Shelter converted nine of Intercept's ten losses into wins, but it also converted three wins to losses and eight wins to draws. The small sample does not establish an improvement over Intercept. The [larger independent test](../focus/README.md) found a 1.29 point gain for fixed Shelter [−0.51, 3.13]. Reproducing the local report also generates `runs/s7/contact-shelter.json` if Shelter remains the top training option. The saved `local.json` remains the learned policy.
