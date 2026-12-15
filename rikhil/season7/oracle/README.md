# Oracle

Oracle is a level-45 Overlord controller for the offline duel simulator. It keeps a frozen pilot running every frame. At each decision it can retain that pilot's commands, change the drone target, or change movement. The training code compares three ways to choose these interventions. A model contains one fixed legal build for the entire game.

## Reproduce a run

Run the following from `rikhil/` after the usual simulator setup. The `public` recipe needs only the checked-in models and source files. The output directory is created automatically.

```sh
node --test test/oracle.test.js
node season7/oracle/config.js oracle-public snow 460000000 full q public
S4_MAX_WORKERS=4 node season7/oracle/train.js oracle-public runs/s7/oracle-public-in.json
S4_MAX_WORKERS=4 node season7/oracle/evaluate.js oracle-public-test runs/s7/oracle-public.json runs/s7/oracle-public-in.json 480000000 12 1500
```

The arguments to `config.js` are run name, pilot, start seed, scale, learner and roster. The public pilot can be `snow`, `talon` or `pioneer`. Use `smoke` for an integration check, `pilot` for a single short round, `small` for two 900-start rounds, `full` for four 5,600-start rounds, or `large` for five 9,000-start rounds. Every round also runs multiple alternatives per sampled decision and a separate two-seat validation schedule. The exact game count depends on how many decisions the controllers survive to make. The `paired` learner runs only the first method below.

The optional `internal` roster reproduces the earlier selection league when `runs/s7/{allstars,duofit-in,mix-in}.json` are available. For example, `node season7/oracle/config.js oracle-q S11 430000000 full q internal` uses the Snow build and the original larger league. Keep the generated input when comparing exact data distributions. The public recipe uses a smaller roster.

## Training

One replay group starts with a randomly scheduled decision on an ordinary rollout. The trainer reruns the same opponent, mode, seed and seat from the start, forcing one alternative option at that decision only. The previous commands and delivered frames are deterministic. The trainer checks equality of the decision time and all 40 observation features across the matched branches. The original pilot action is always measured. Every option can regain control at the next decision according to the currently deployed network.

* **Paired regression** estimates each alternative's change in terminal result and health balance relative to letting the pilot act at that decision. Each of three small networks fits only the measured alternatives.
* **Fitted Double Q** uses two critics, each with a default-action value and eight advantages relative to it. The first sweep fits discounted observed returns. In subsequent sweeps a frozen critic chooses the next action and the other estimates its value. Targets mix 68% of this temporal-difference update with 32% of the sampled return. The discount accounts for elapsed game ticks. Terminal branches have no bootstrap term. Each critic omits a random subset of states to reduce correlation.
* **Distillation** converts each critic's final counterfactual targets to probabilities over the actions actually tried. A single network learns their mean distribution with masked cross-entropy. The student imitates these branch preferences, which can still be noisy.

These methods share matched rollouts and validation schedules. Their targets and losses differ, so a score difference cannot isolate the effect of bootstrapping alone. The learner sees true health and results only when computing rewards. Deployment uses the rounded visible camera, its short history, the equipped build and public arena dimensions. It has no opponent build, hidden health, seed or simulator handle.

## Reading the output

`runs/s7/<name>.json` contains game and tick totals in `usage`, selections in `history`, the accepted policy in `model`, and one learned proposal per completed round in `archive`. A run can retain the original pilot. With `q`, `comparison` also holds the unmodified pilot and the last round's best validation margin for each learner. Each model works directly with `createAgent`.

The last three arguments to `evaluate.js` are the first held-out seed, starts per opponent per distinct mode and the tick limit. The script checks for overlap with the run's training and validation range. Each start is played in both seats. Scores award one point for a win and half for a draw. The output records games, counts of options selected, games with at least one override, opponent and mode summaries, and paired differences with 95% bootstrap intervals resampling whole starts within each mode. Report these fresh comparisons separately from validation. The simulator and this fixed opponent pool limit what the results imply for other environments.
