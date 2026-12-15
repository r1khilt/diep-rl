# Parallax · planning two fans ahead

**Keep Ribbon.** On this pilot the planner chose the same reverse split pattern in all 2,699 eligible states. It changed 52.00% of delivered commands, including repeated aim commands between releases. The model learned some motion and lane dynamics but its value estimates failed to beat the training mean. No match result here establishes a gain from planning.

## What happened

The [paired archive](results.json) covers 180 fresh games on 30 starts. Each of ten rivals played both seats on one independent start in each of standard, arena and open. A game ended at knockout or 1,500 ticks. These estimates give a draw half a point. All three actors shared Ribbon's movement policy and firing schedule. Different aim can still change later movement through recoil or later observations.

| Actor | Wins | Losses | Draws | Score | Against four held-out rivals |
|---|---:|---:|---:|---:|---:|
| Ribbon | 24 | 8 | 28 | 63.33% | 64.58% |
| One step | 29 | 11 | 20 | 65.00% | 64.58% |
| Parallax | 24 | 13 | 23 | 59.17% | 64.58% |

Parallax scored −4.17 percentage points against the Ribbon control [−14.17, +5.83] and −5.83 against one-step planning [−17.50, +5.00]. These 95% paired intervals resample whole starts 4,000 times within mode, keeping both seats together. The opponent mix can vary across resamples. The one-step variant picked left 1,708 times, reverse split 942 times and Ribbon once. It changed 58.32% of commands. The runs used two CPU workers. Training data took 48 games, 29,183 ticks and 8.47 seconds. Scoring used 206,770 ticks and 60.81 seconds. The [checkpoint](local.json) records the exploratory pilot.

## Forecasts on withheld starts

Training data used 24 starts with both seats and six opponents. Three complete starts were removed before training, leaving 1,334 transitions for fitting and 204 for testing. Of the 123 eligible held-out decisions, 106 also saw the opposing fan on the next decision and 90 on both future decisions. The following errors are mean squared errors on normalized signals. Motion and pressure compare with repeating the last camera values. HP and continuation value compare with the average eligible training label. These are small correlated samples.

| Predicted signal | Model | Simple baseline |
|---|---:|---:|
| Separation | 0.01842 | 0.01111 |
| Rival velocity after 16 ticks | 0.09546 | 0.14194 |
| Rival velocity after 32 ticks | 0.11937 | 0.21186 |
| Lane pressure after 16 ticks | 0.06286 | 0.09885 |
| HP lost on each side | 0.14585 | 0.14820 |
| Future return | 0.85332 | 0.74469 |

## Method

- [Observations](index.js) use the delivered camera, elapsed ticks and public map side. Motion, wall distances, turn estimates and pressure in visible lanes form 32 signed bytes scaled by 63. The optical tracker sees constant health and no pilot command. The learned model receives no health, seat, rival identity, simulator state or seed. Ribbon keeps its usual command when the fan is unconfirmed or timing gaps are detected.
- At tick 96 and then every 16 ticks the collector samples uniformly among Ribbon, a left or right shift by 28 pixels, or either sign of a 38-pixel alternating wing shift. All angles are capped at 0.17 radians. The actor keeps the same choice through the block. The evaluator stores both health changes separately in units of 1/64 HP. Each transition takes 37 bytes before transport encoding.
- The [PyTorch model](train.py) embeds each action, combines it with encoded camera state and predicts the next camera vector by a residual update. A second training step feeds that prediction back through the same model using the next sampled action. Two softplus heads estimate HP losses in units of 16 HP, ignoring regeneration. A value head estimates four subsequent blocks of net damage and a win or loss bonus at any terminal boundary in that window. The discount is 0.88 per block. The value targets follow the randomized behavior policy. A timeout pays no terminal bonus.
- [Deployment](network.js) computes expected enemy loss minus own loss with a 0.008 cost for a nonzero choice. Greedy adds the discounted continuation value. Parallax compares all 25 pairs of consecutive actions, adding a discounted value after the second prediction. A forecast with the visibility indicator at or below 0.5 allows only Ribbon on the second step. The actor executes only the first block and replans. JavaScript and PyTorch differed by less than 0.0000004 on sampled predictions and final two-step action scores.
- The training opponents were Kestrel, Cover, Duelist, Helm, Echo and Sparrow. Scoring also included Breach, Shadow, Pulse and Surge. All are Spread Shot pilots, and several share prior controllers. The additional pilots test limited transfer.

For the next experiment the most useful question is whether **matched actions from the same state** can distinguish local opportunities. Random trajectories mix the effect of aim with opening difficulty and damage already in flight. Replaying all five patterns after an identical prefix and centering their returns isolates the observed differences.

## Reproduction

From `rikhil/`, with simulator dependencies and PyTorch installed, run the following commands with fresh output names.

```sh
node season7/parallax/config.js
S4_MAX_WORKERS=2 node season7/parallax/shard.js parallax-smoke runs/s7/parallax-in.json 0 24 640
runs/s7/torch-env/bin/python -B season7/parallax/train.py runs/s7/parallax-fit.json runs/s7/parallax-smoke.json
S4_MAX_WORKERS=2 node season7/parallax/evaluate.js parallax-probe runs/s7/parallax-fit.json 934000000 1 1500
node --test test/parallax.test.js
```

For a larger run, the shard arguments after the config are the opening offset, opening count and optional tick cap. The default cap is 960. A block of 1,440 starts yields 2,880 games. Use different offsets in 933M and list all shards after the fit output path. The learner checks for overlapping starts, mismatched configurations and incomplete records before fitting. Validation starts are reserved in 934M. The repetition argument multiplies the 30 distinct starts per comparison.
