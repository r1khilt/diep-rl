# Cascade

Can a controller choose when to rely on a learned counter-response by comparing short simulated alternatives from exactly the same starting position? Cascade is one offline rollout improvement step on Intercept. It values short sequences of releases. At deployment it repeatedly selects among the same three options from camera observations alone.

## Matched rollout data

Each training start is played in both seats against one of Intercept, Orbitals, NoAction and Venture. Each seat plays three deterministic trajectories. The actor always uses Intercept for movement, fire and the initial aim command. The earliest intervention tick is sampled from 64, 112, 160, 208, 256 and 304 using an independent stream. The first eligible release within the next 64 ticks opens a 48-tick window. Intercept leaves every command intact. Orbitals predicts how its proposed bearing changes future motion. NoAction uses the same motion network while holding the proposed change at zero.

Within a window, the selected expert computes a new aim on every eligible release. Its history contains actual executed commands. After the window all branches return control to Intercept indefinitely. They use the same continuation policy in the resulting different states. Each rollout ends 192 ticks after the sampled threshold or at elimination. The collection code verifies a common pre-action feature vector and tick, identical games for any unchanged branch, and the intervention cutoff. Tests also check the full no-op trajectory including the continuation, and verify that edited branches return the frozen command after the cutoff.

Each alternative's return is its change versus Intercept in damage dealt minus damage received, divided by 70, plus 0.75 times its change in terminal result (win +1, draw 0, loss −1). The common prefix cancels out. This is a **shaped short-horizon return**. A high rollout return need not imply a higher full-game score. The auxiliary task predicts the paired change in opponent transverse displacement 24 ticks after the decision. The target is oriented in the decision frame, relative to a coasting opponent, and scaled by 24 pixels. It is omitted when tracking breaks or a branch ends early.

## Policy

An ensemble of eight 22 → 24 → 16 → 4 tanh networks takes clipped, quantized camera, motion, pressure and forecast features available before the first changed command. Two outputs estimate return differences, and two predict changes in opponent motion. The auxiliary outputs share hidden layers with the return estimates. Only the two return estimates and their ensemble spreads enter action selection. The policy chooses the highest mean return minus 0.25 times the ensemble standard deviation, requiring an advantage above 0.015 to override Intercept. Reward uses identical initialization, bootstrap samples and optimization without auxiliary loss. Whole starts are sampled together.

Every fourth 16-start block is withheld from fitting. Each block covers all four rivals and four modes. Held-out rollout diagnostics use only windows that actually opened. Training uses one intervention per game with a frozen continuation. Deployment chooses again at the first eligible release at least 48 ticks after the previous choice. The resulting state distribution can differ substantially from training. Full paired matches are the performance test.

## Reproduction

Run from `rikhil/` with the simulator, modern Node and CPU PyTorch. The scripts store intermediate rollout records, fits and full comparisons in the ignored `work/` directory. Only the final controller and compact evidence are exported as `local.json` and `pilot.json`.

```sh
export S4_MAX_WORKERS=3
d=season7/cascade/work
py=runs/s7/torch-env/bin/python
node season7/cascade/shard.js smoke
node season7/cascade/shard.js pilot
"$py" -B season7/cascade/fit.py "$d/fit.json" "$d/pilot-in.json" "$d/pilot.json"
node season7/cascade/evaluate.js pilot
node season7/cascade/cost.js
node season7/cascade/report.js
node --test --test-concurrency=1 test/cascade.test.js
```

## Method references

- Michail G. Lagoudakis and Ronald Parr (2003), *Reinforcement Learning as Classification*, NeurIPS 16. Rollouts supply action comparisons for an approximate policy improvement step. Cascade regresses paired return differences.
- Richard S. Sutton, Doina Precup and Satinder Singh (1999), [Between MDPs and semi-MDPs](https://doi.org/10.1016/S0004-3702(99)00052-1). A selected expert is a temporally extended action with a fixed cutoff.
- Max Jaderberg and colleagues (2017), [Reinforcement Learning with Unsupervised Auxiliary Tasks](https://arxiv.org/abs/1611.05397). Cascade uses an auxiliary prediction loss on observed opponent movement to shape the shared representation.

## Scaling recipe

The full configuration spans 32,768 starts, six short games each. Split into 32 shards of 1,024 starts at offsets 0, 1,024, …, 31,744 with distinct names and identical inputs. The zero-offset example below shows one worker. A smaller contiguous prefix divisible by 64 starts is also valid. The trainer checks the original configuration hash, paired seats, schedule, branch identities and reported volume. It excludes a held block in every group of four blocks as for the pilot.

```sh
p=runs/s7
py=runs/s7/torch-env/bin/python
node season7/cascade/config.js cascade-full full
S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/cascade/shard.js cascade-s00 "$p/cascade-full-in.json" 0 1024
# Gather the selected shards before fitting.
"$py" -B season7/cascade/fit.py "$p/cascade-fit.json" "$p/cascade-full-in.json" "$p"/cascade-s[0-9][0-9].json --epochs 14 --batch 512 --members 8
node season7/cascade/evaluate.js cascade-check "$p/cascade-full-in.json" "$p/cascade-fit.json" 1378500000 16 1500
S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/cascade/evaluate.js cascade-check "$p/cascade-check-in.json"
node season7/cascade/report.js cascade-summary "$p/cascade-full-in.json" "$p/cascade-fit.json" "$p/cascade-check.json"
```

The proposed full confirmation costs 6,144 games. All compared policies face the same starts, both seats. Evaluation validates exported ensemble moments and choices against PyTorch reference examples before playing. The report writes the selected preset to `runs/s7/cascade-summary-model.json` and evidence to `runs/s7/cascade-summary.json`.

## Local rollout evidence

The pilot completed 1,536 short games from 256 starts and 572,216 ticks. A decision opened on 455 of 512 seat-specific prefixes. Of 910 active alternative branches, 897 changed at least one release and 829 supplied a matched response target. Only 48 games ended decisively. Most of the signal was short-horizon damage. The fit used 346 windows and held out 109.

| Held-out rollout diagnostic | Reward | Cascade | Always predict zero |
| --- | ---: | ---: | ---: |
| Return difference RMSE | 0.476 | 0.471 | 0.468 |
| Response difference RMSE in pixels | — | 20.43 | 23.04 |
| Observed shaped gain over Intercept | 0.0057 | 0.0085 | 0 |

On those same active windows, always choosing Orbitals gained 0.0588 and always choosing NoAction gained 0.0266. Predicting motion helped on its auxiliary target, while neither learned estimate beat a constant zero on return error. The pilot report includes 4,000 paired bootstrap resamples of the held-out starts within opponent and mode for these short-window diagnostics.

## Local whole-game comparison

The six controllers played 768 full duels on 64 fresh starts, both seats, capped at 1,500 ticks. This used 932,941 simulated ticks. Every controller faced eight rivals twice in each of standard, physics, arena and open. The core consists of Intercept, Orbitals, NoAction and Venture. Press, Sweep, Latest and Response were excluded from rollout collection. The first three are Venture variants, so the excluded group shares policy ancestry with a training opponent.

| Controller | All W/L/D | All points | Core points | Excluded points |
| --- | ---: | ---: | ---: | ---: |
| Intercept | 29/32/67 | 48.83% | 49.22% | 48.44% |
| Orbitals | 36/35/57 | 50.39% | 50.00% | 50.78% |
| NoAction | 35/34/59 | 50.39% | 51.56% | 49.22% |
| Venture | 20/24/84 | 48.44% | 46.88% | 50.00% |
| Reward | 39/34/55 | 51.95% | 45.31% | 58.59% |
| Cascade | 43/31/54 | 54.69% | 54.69% | 54.69% |

A win scores 1, a draw 0.5. Whole-game uncertainty uses 4,000 paired bootstrap resamples of starting positions within mode, retaining both seats and allowing opponent counts to vary. Cascade's field difference in percentage points was +5.86 versus Intercept (95% interval −2.34 to +14.06), +4.30 versus Orbitals (−3.52 to +12.11), +4.30 versus NoAction (−4.69 to +13.28) and +2.73 versus Reward (−4.69 to +9.77). None establishes an advantage. Against Intercept directly, Cascade had five wins, seven losses and four draws. Its higher average score on the panel does not establish head-to-head superiority.

Cascade chose Intercept 590 times, Orbitals 1,209 times and NoAction 759 times, changing 13,471 of 42,658 eligible launches. On six timed replays of 1,280 common camera frames, median CPU time per frame was 104.4 microseconds for Cascade, 106.6 for Orbitals and 79.9 for Intercept. These machine-dependent measurements exclude simulator and startup costs.

For a prospective larger confirmation of the same small fit, preserve the pilot's ignored intermediate files or regenerate them. Generate this input separately from any full-data fit.

```sh
d=season7/cascade/work
node season7/cascade/evaluate.js cascade-pilot-check "$d/pilot-in.json" "$d/fit.json" 1378200000 16 1500
S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/cascade/evaluate.js cascade-pilot-check runs/s7/cascade-pilot-check-in.json
node season7/cascade/report.js cascade-pilot-summary "$d/pilot-in.json" "$d/fit.json" runs/s7/cascade-pilot-check.json
```

## Independent full training runs

To compare separately fitted policies, allocate a unique numeric run index and a unique file prefix per replication. The arguments are the prefix, run index, starts per run, starts per shard and repeats per evaluation cell. These commands prepare files locally. They launch no workers.

```sh
node season7/cascade/scale.js cascade-r00 0 4096 1024 16
node season7/cascade/scale.js cascade-r01 1 4096 1024 16
node season7/cascade/scale.js cascade-r02 2 4096 1024 16
```

The first example generates `runs/s7/cascade-r00-in.json` and `runs/s7/cascade-r00-plan.json`. Each plan lists all jobs in `shards`. The existing cloud runner uses each job's `name`, `entry` and `args`, with a copy of the same input on every worker. Collect every listed output before using `commands.fit` and `commands.packet` on the coordinator. Stage the resulting input and launch the plan's `evaluation` job. Retrieve its output before running `commands.report`. The example costs 24,576 short training games and 6,144 full confirmation games per run. These counts are planned quantities.

For each run, training starts and independent intervention-time streams each reserve 32,768 positions. The bootstrap and network initialization range starts at 1377900000 plus 64 times the run index. Use indices 0–62 for studies. Index 63 is reserved for a small local pipeline check. Training size and shard size must be multiples of 64, from 64 to 32,768. A shorter final shard is allowed. A common confirmation panel starting at 1378700000 retains pairing across independently trained controllers, separate from the local pilot, larger pilot confirmation and single full-fit panel. A different unused panel seed may be given as the last argument. Use the same seed and repeat count for all replications in a comparison.

```sh
node season7/cascade/aggregate.js cascade-pooled runs/s7/cascade-r00-summary.json runs/s7/cascade-r01-summary.json runs/s7/cascade-r02-summary.json
```

The aggregator checks each training configuration against the frozen roster and rejects repeated run indices, incomplete training volumes, inconsistent hyperparameters or evaluation schedules and unequal fixed-control outcome vectors. It compares Cascade to the corresponding Reward fit and each fixed controller. Within each bootstrap draw it samples whole starts within mode and applies the same draw to all fits, preserving both seats. `fixedRuns` describes uncertainty across starting positions for those fits. `resampledRuns` also samples the fitted policies with replacement. The latter is exploratory with few runs. Inspect each individual run and the standard deviation across runs.

## Three completed replications

The [archive](replicas.json) contains runs 1, 2 and 3. Each fit used 4,096
starts divided into two 2,048-start shards, for 24,576 training games and
6,144 evaluation games. Together they consumed **92,160 games and
50,341,503 ticks**. Run 0 had incomplete training and was excluded.
All three runs used the same 512 evaluation starts and both seats.
The four fixed controls therefore give a repeated check on reproducibility.
The test contains 512 unique starts, even after pooling the three fits.

| Controller | Average score | Cascade minus controller, pp | 95% interval |
| --- | ---: | ---: | ---: |
| Orbitals | 55.86% | −4.98 | [−7.63, −2.33] |
| NoAction | 51.71% | −0.83 | [−3.40, +1.73] |
| Cascade | 50.88% | — | — |
| Reward | 50.86% | +0.02 | [−1.76, +1.95] |
| Intercept | 49.85% | +1.03 | [−0.99, +3.22] |
| Venture | 48.49% | +2.39 | [−0.08, +4.82] |

Each fit lost to Orbitals on panel score. Against the four excluded
opponents the difference was −4.39 points [−8.20, −0.65]. Retain Orbitals
for the regular camera mirror. The extra prediction target supplied no
clear gain over Reward alone. Intervals here resample starts and training
replications. There are only three independent fits.

To reproduce, use indices 1, 2 and 3 with 4,096 starts, a shard size of
2,048 and 16 repeats in the commands above. Keep all three fitted
checkpoints and evaluation files and run `node season7/cascade/archive.js export`.
Use `node season7/cascade/archive.js` to audit the committed archive.
Verification checks the original training and evaluation hashes, both
learned outputs of each fit, the reference PyTorch predictions, the
paired results and the bootstrap calculations.
