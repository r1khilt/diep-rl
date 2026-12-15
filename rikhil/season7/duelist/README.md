# Duelist

## Small pilot and held-out results

The learned pilot gained 6.85 percentage points over Kestrel on a 12-start comparison. Its record was 69 wins, 28 losses and 71 draws. The improvement came with 12 extra losses. The clearest gains were against Sparrow, Echo and Breach. It lost ground against Cover. These results justify a larger independent comparison before promotion.

The two-worker pilot played 240 games over 24 opening seeds in 72.4 seconds, totaling 271,064 ticks. Every seat reached its decision. Each opening provided four alternatives in addition to the baseline. Surge won the training comparison, scoring 9–3–18 on its 30 sampled games with a matched gain of 8.33 points. It became the fixed control. The forest used 36 trees of depth at most three.

Evaluation used four new starts per mode in standard, arena and open conditions. All seven opponents and both seats shared each start. The 504 physical games included three policies and a 1,500-tick limit. The paired intervals use 4,000 bootstrap resamples of starts within mode, with opponents and both seats kept together. Only 12 independent starts contribute to each estimate. Counts below are wins, losses and draws in that order.

| Opponent | Kestrel | Fixed Surge | Learned |
|---|---:|---:|---:|
| Kestrel | 4–4–16 | 4–4–16 | 4–3–17 |
| Cross | 4–4–16 | 4–4–16 | 5–3–16 |
| Sparrow | 10–4–10 | 18–3–3 | 18–3–3 |
| Cover | 4–2–18 | 3–6–15 | 4–7–13 |
| Pulse (held out) | 1–2–21 | 3–5–16 | 4–5–15 |
| Echo (held out) | 5–0–19 | 16–4–4 | 17–3–4 |
| Breach (held out) | 6–0–18 | 17–5–2 | 17–4–3 |
| All | 34–16–118 | 65–31–72 | 69–28–71 |
| Score | 55.36% | 60.12% | 62.20% |

- Learned versus Kestrel was +6.85 points [1.49, 12.20]. The four training opponents contributed +3.65 points [−2.08, 9.90] and the three withheld policies +11.11 points [2.08, 19.44]. The held-out variants still share the same tank family.
- Kestrel and Cross produced identical results and durations against the baseline. Other methods showed differences. Removing Cross yielded +7.29 points [1.39, 13.19] over Kestrel.
- Of 118 previous draws, 42 became wins and 21 became losses. The loss rate rose by 7.14 points [0, 16.07]. Counting a loss as two lost wins, the net difference was +0.065 per game [−0.107, 0.232].
- The learned pilot used Surge 147 times, Pinwheel 14 times, Scissor five times and Kestrel twice. Compared with fixed Surge, the 21 alternative choices preserved all 65 wins, added four wins and reduced losses by three. The overall score difference was +2.08 points [0.30, 4.46]. Small counts and common starts make this a preliminary estimate.

The compact [paired outcomes](confirmation.json) are ordered by repetition, mode, opponent and seat. Each entry records the terminal result and selected option. The tests reconstruct the paired comparisons and replay the first game with each saved model.

## Method

Duelist keeps Kestrel's exact Spread Shot build. Its opening controller is Kestrel. After at least 80 ticks and 24 confirmed Spread Shot observations, it can choose one of six options for the rest of the duel. It uses Kestrel's original action outside a visible, recognized fan or after detecting camera lag. This gate was tested on sample openings against all 47 other legal classes. It cannot guarantee that every possible visual configuration is unambiguous.

The 14 inputs summarize movement speed, lateral drift, turning and reversals, pressure in the central and outer lanes, nearby friendly projectiles, both distances to a wall, separation and its change, and visible own health. No class name, evaluation condition, random seed, private state or opponent HP reaches the controller. Both the training and evaluation harnesses compare the decision tick, the exact public vector and both health readings across branches. The health comparison is a replay diagnostic outside the model.

| Choice | Behavior |
|---|---|
| Kestrel | Keep the original action |
| Shield | Change to Cover's movement settings after the opening |
| Scissor | Use Shield movement and alternate the target flank within a fan |
| Sweep | Keep Kestrel movement and follow lateral motion with the wing shots |
| Pinwheel | Use a shorter orbit with a 21-tick turn interval and alternate flanks per fan |
| Surge | Close behind friendly shots, with a brief forward push when enemy pressure is low |
| Rail | Follow the target along walls on longer turns with alternating flank shots |

The training schedule plays a reference and a random sample of alternatives on both sides of each start. Each label is the difference in whole-game utility against Kestrel from the same start and seat. A knockout scores 1, a loss 0 and a draw 0.465 in training. No reward uses damage, surviving health or partial progress. Evaluation always scores draws at 0.5.

Each tree samples starts with replacement, keeping both seats together. It splits the opening vectors at random candidate thresholds when the branches improve the fit to paired utility differences. Per-option estimates shrink toward their parent and incur a heuristic variance penalty. The mean recommendation across trees must exceed a threshold to override Kestrel. The fixed control is the single nonbaseline tactic with the best matched mean training gain.

## Shadow companion

Shadow uses the fitted Duelist but checks the opening before permitting an override. From visible changes in our own and the opponent's position, it reconstructs the aim an opposing Cross-style fan would have used. It compares those predictions to newly visible wing pellets. The previous frame's body position supplies the muzzle origin. This reduces the error introduced by tank movement between release and observation.

The check requires at least eight visible wing pellets, two errors larger than 0.116 radians, an outlier fraction of at least 9%, mean clipped error of at least 0.054 radians and at least 45% visible own health. Otherwise it stays with Kestrel. The development screen used 24 starts for each training rival. At the diagnostic sample time and with the health check held open, Sparrow's fan passed the discrepancy test on all 24 openings, while Kestrel, Cross and Cover passed on none. The thresholds are tuned development choices. The diagnostic sample time can differ from the actual decision tick.

The follow-up compares unchanged Kestrel, learned Duelist and Shadow on a disjoint schedule. Before reading those results, the criteria were a higher win count minus twice the loss count than Kestrel, at least Kestrel's ordinary score, and fewer losses than Duelist.

### Independent comparison

The [second record](verification.json) covers 12 more shared starts, with the same three modes, 1,500-tick limit, seven opponents and both seats. Every game was simulated. Each Shadow outcome and duration were checked against the controller it chose.

| Opponent | Kestrel | Duelist | Shadow | Shadow interventions |
|---|---:|---:|---:|---:|
| Kestrel | 0–0–24 | 8–3–13 | 0–0–24 | 0 |
| Cross | 0–0–24 | 8–3–13 | 0–0–24 | 0 |
| Sparrow | 10–1–13 | 17–4–3 | 17–3–4 | 20 |
| Cover | 4–3–17 | 4–7–13 | 4–3–17 | 0 |
| Pulse | 1–1–22 | 5–5–14 | 1–1–22 | 0 |
| Echo | 5–3–16 | 19–4–1 | 17–4–3 | 22 |
| Breach | 6–0–18 | 13–4–7 | 13–4–7 | 23 |
| All | 26–8–134 | 74–30–64 | 52–15–101 | 65 |
| Score | 55.36% | 63.10% | 61.01% | |
| Wins minus twice losses | 10 | 14 | 22 | |

Shadow passed the three criteria, gaining 5.65 points [2.98, 8.04] over Kestrel and avoiding 15 losses compared with Duelist. It surrendered 22 wins compared with Duelist. The paired cost in ordinary score was 2.08 points [−2.08, 6.25]. On the loss-averse metric, Shadow gained 0.071 per game [0.006, 0.131] over Kestrel and 0.048 [−0.083, 0.179] over Duelist. Its gains came entirely from recognizing different firing patterns. The strict Kestrel and Cross mirrors stayed unresolved.

Pooling only the unchanged candidates on both schedules gives Duelist 143–58–135 (62.65%) and Kestrel 60–24–252 (55.36%). The paired gain was 7.29 points [2.68, 11.61] across 24 starts. The gain remained 7.29 points after removing Cross. Against Kestrel alone Duelist scored 12–6–30, ahead by 6.25 points [−1.04, 13.54]. The four training opponents collectively yielded +4.43 points [−0.78, 9.38] and the three held-out opponents +11.11 points [3.82, 18.06]. Across all games the loss-averse gain was 0.045 per game [−0.092, 0.176]. These small panels favor Duelist for resolving draws and Shadow for reducing the added risk, with uncertainty in the strict mirrors.

## Reproduction

From `rikhil/`, run the following for the small comparison. The fixed and learned checkpoint files are `surge.json` and `local.json` respectively.

```sh
node season7/duelist/config.js duelist-pilot 871000000 pilot
S4_MAX_WORKERS=2 node season7/duelist/train.js duelist-pilot runs/s7/duelist-pilot-in.json
S4_MAX_WORKERS=2 node season7/duelist/evaluate.js duelist-pilot-eval runs/s7/duelist-pilot.json runs/s7/duelist-pilot-in.json 879000000 4 1500
node season7/duelist/diagnose.js runs/s7/duelist-pilot-eval.json
node season7/duelist/profile.js
S4_MAX_WORKERS=2 node season7/duelist/companion.js
node season7/duelist/risk.js runs/s7/duelist-shadow.json
node season7/duelist/verify.js
S4_MAX_WORKERS=2 node --test test/duelist.test.js
```

The larger recipes use the same runner and an embedded roster. The full preset schedules 3,600 starts with three alternatives in both seats, totaling 28,800 games. The large preset uses 9,600 starts with five alternatives, totaling 115,200 games. Both have a 1,500-tick horizon. The optional input field `seconds` ends collection after the current batch, then fits on completed games. The checkpoint contains `done`, `usage.jobs` and `skipped`. A skipped seat failed to reach a decision and contributes no preference label.

```sh
node season7/duelist/config.js duelist-main 872000000 full
node season7/duelist/config.js duelist-large 873000000 large
S4_MAX_WORKERS=8 node season7/duelist/train.js duelist-main runs/s7/duelist-main-in.json
S4_MAX_WORKERS=8 node season7/duelist/evaluate.js duelist-main-eval runs/s7/duelist-main.json runs/s7/duelist-main-in.json 879100000 30 1500
node season7/duelist/diagnose.js runs/s7/duelist-main-eval.json duelist-main-analysis
```

Use the same held-out schedule across model variants for paired comparisons. Confirm any choice on another seed block, for example 879200000. In the diagnostic transition matrices, rows are baseline outcomes and columns are challenger outcomes, ordered win, draw, loss. Comparisons conditional on the option chosen are observational. Only the full paired comparisons measure the net effect of switching policies.

## Continuing a partial collection

A worker that reaches its time cap can leave an intact checkpoint after
a whole batch. Preserve the input recipe and the partial file, then use
a different output name. For example, the standard large run can resume with

```sh
S4_MAX_WORKERS=5 node season7/duelist/train.js duelist-large runs/s7/duelist-large-in.json runs/s7/duelist-large-partial.json
```

[The loader](resume.js) consumes the same random tactic draws from the
beginning, checks the recorded enemy, mode, seat order, features and
outcome keys, and resumes at the first missing start. It requires a
matching recipe digest for new checkpoints. Older archives have no
digest, so compare their input files separately. The final counters
include the recovered prefix once. Uncollected games after the last
checkpoint do not count even if they consumed compute.
