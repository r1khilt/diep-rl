# Regret · Paired tactical corrections for Cross

**Keep Cross.** The small fitted policy scored 54.63% against 58.33% for the original Cross. The sample leaves substantial uncertainty. The larger presets below are separate experiments.

## What the model learns

Each start gets one randomly chosen eligible decision, with seat balanced by start index. Both controllers run from tick zero. The reference keeps Cross throughout. Each alternative repeats the same prefix, changes one option, and falls back to Cross after the option expires. The harness checks both ordered camera frames at every tick through the fork, every earlier command, the opponent command at the fork, and the exact decision vector. An unreachable decision consumes one simulation and produces no training label.

Each label is the alternative's return minus the reference return. The return is 0.7 times signed terminal outcome plus 0.65 times remaining HP fraction difference, measured at death or the fixed post-fork horizon. Only the training harness reads actual health. The deployed controller sees the delivered camera and public map size. It runs Cross every frame and uses its original command on action zero, outside a recognized Spread Shot fan, or when the fan clock detects lag. A perfectly regular delayed view can escape that check.

At least 48 ticks separate decisions. A ridge regression for each option predicts its paired gain from 26 features. These include relative motion, smoothed turning rate, variance of velocity changes, outgoing pressure, incoming projectiles and wall proximity. Options adjust fan width, reverse the tracking wing, lead a turn, brace for 12 ticks, steer into the turn for 16 ticks, or press for 21 ticks. A leverage-adjusted residual covariance estimate penalizes uncertain predictions. The model stays with Cross when no adjusted gain exceeds the threshold. This penalty is a heuristic. Training varies one decision at a time, while deployment can change many decisions over a longer game.

## Local pilot

An initial 20-setting screen used six separate development starts with both seats and 500 ticks to choose a fixed wide-stack control. It used a continuous aim override. The evaluation applies the fixed change through the same eligibility gate as the learned policy.

Of 140 scheduled training starts, 110 reached the requested decision. Each provided three alternatives sampled without replacement. The two workers ran 470 simulations and 150,703 ticks in 23.2 seconds. All 330 replay checks passed, covering 52,641 pairs of delivered frames. Every option had a negative pooled mean gain. No option had more than 56 independent training labels.

Evaluation used 27 fresh starts, three per opponent and mode combination across Cross, Sparrow and Rook in standard, open and arena. Both seats played every start for up to 1,200 ticks. Rook uses Cross with a Factory-specific override, and showed identical traces to Cross on the tested mirror starts. The schedule therefore gives extra weight to Cross-like play. It took 162 games and 185,625 ticks.

| Policy | W | L | D | Points | Difference vs Cross, 95% paired interval |
|---|---:|---:|---:|---:|---:|
| Cross | 12 | 3 | 39 | 58.33% | — |
| Fixed wide | 2 | 2 | 50 | 50.00% | −8.33 pp [−14.81, −1.85] |
| Learned | 8 | 3 | 43 | 54.63% | −3.70 pp [−11.11, +3.70] |

Draws count for half a point. The learned policy changed 530 of 911 decisions. It scored 2–3–31 against Cross and Rook combined and 6–0–12 against Sparrow. Its advantage over fixed wide was +4.63 points [−0.93, +10.19]. Intervals resample starts within each mode 4,000 times, keeping both seats and all policies together. Small counts and many draws limit precision.

`local.json` is the research checkpoint. `confirmation.json` stores training counts, evaluation summaries and the result sequence for each policy. Sequence order is repetition, opponent, mode, then seat. The seed increases by one per pair. The test suite reconstructs the paired estimates from those sequences.

## Reproduce from rikhil/

```sh
S4_MAX_WORKERS=2 node season7/regret/survey.js
node season7/regret/config.js regret-pilot 867000000 pilot
S4_MAX_WORKERS=2 node season7/regret/train.js regret-pilot runs/s7/regret-pilot-in.json
S4_MAX_WORKERS=2 node season7/regret/evaluate.js regret-eval runs/s7/regret-pilot.json runs/s7/regret-pilot-in.json 869000000 3 1200
S4_MAX_WORKERS=2 node --test test/regret.test.js
```

## Larger experiments

```sh
node season7/regret/config.js regret-main 861000000 full
node season7/regret/config.js regret-aim 862000000 full aim
node season7/regret/config.js regret-move 863000000 full move
node season7/regret/config.js regret-large 864000000 large
S4_MAX_WORKERS=8 node season7/regret/train.js regret-main runs/s7/regret-main-in.json
S4_MAX_WORKERS=8 node season7/regret/evaluate.js regret-main-eval runs/s7/regret-main.json runs/s7/regret-main-in.json 869100000 30 1500
```

Each full run schedules 15,000 starts with three alternatives and a horizon of 205 ticks, for at most 60,000 simulations. The large preset uses 28,000 starts, four alternatives and 260 ticks, for at most 140,000 simulations. Replace the run name consistently to train each variant. An optional positive `seconds` field in the input stops training after a completed batch. Check `done`, `matched` and `usage.jobs` for actual progress. Training `counts` reflect in-sample recommendations. The evaluation command defaults to pilot, fixed wide and learned, and also accepts a final comma-separated list such as `pilot,wide,learned,unpenalized`. Reuse the same evaluation schedule across variants for paired comparisons and reserve new starts to confirm any selected winner.
