# Argos closing experiment

Can an asymmetric finish break a full-rate mirror draw? Keep Lumen unchanged through tick 1,319. Count own visible pellets inside 54 pixels of the opponent, giving centers 1.5 weight and decaying by 0.997 per frame. This is a pressure proxy. It can count the same pellet repeatedly and does not measure damage. Neither opponent health nor the simulator state enters the policy.

On the first eligible visible frame from tick 1,320, compare pressure and own HP against trained thresholds. Training sampled both seats of 80 fresh Vortex and Haven2 starts (1798910000 onward), with five arms per case. The choices were unchanged Lumen, aggressive push beginning at 1320, 1380 or 1420, and a moderate approach toward range 335 from 1320. Rank threshold policies by paired terminal gain less 0.6 times the root sum of squared gains, requiring five distinct starts. The moderate approach with pressure at least 20 won on only six eligible training cases. No HP restriction survived.

## Results

800 training games plus 720 evaluation games, 1,992,853 ticks excluding timing. Each evaluation opponent had 36 starts × both seats beginning at 1798930000. Half of starts were standard, a quarter arena and a quarter open. Auriga and the two lower-speed training lines were absent from this fit. All evaluation starts were new. The simulator awarded one point for a win and half for a draw, including timeouts at 1500 ticks. Result arrays are [terminal sign, ticks, pilot HP, enemy HP, changed commands, arm]. Feature order is own HP fraction, pressure, short pressure, range, range change and nearby enemy shot count.

| Opponent | Lumen W/L/D | Closing W/L/D | Changed games |
|---|---|---|---:|
| Vortex | 3/3/66 | 3/3/66 | 1 |
| Haven2 | 14/11/47 | 16/11/45 | 4 |
| Auriga | 3/3/66 | 3/5/64 | 5 |
| Slow (line 15) | 71/0/1 | 71/0/1 | 0 |
| Heavy (line 45) | 62/0/10 | 62/0/10 | 0 |

Both scored 68.89%. Paired difference 0.00 percentage points, 95% interval [−0.56, +0.56] from 4,000 bootstrap resamples grouped by start and stratified by condition. The two extra wins against Haven2 were canceled by two losses against Auriga. Keep Lumen. With only ten games affected, this experiment gives little information on more frequent interventions.

Six independent standard tapes at 1798990100 onward gave 8,614 identical frames. Median process CPU per frame after warmup across five alternating repeats was 125.27 µs for Lumen and 125.90 µs for Closing. Timing includes tracking even on tapes with no action change.

## Reproduction from rikhil/

```sh
node --single-threaded --single-threaded-gc season7/argos/closing/run.js train
node --single-threaded --single-threaded-gc season7/argos/closing/fit.js
node --single-threaded --single-threaded-gc season7/argos/closing/run.js test
node --single-threaded --single-threaded-gc season7/argos/closing/run.js cost
node --single-threaded --single-threaded-gc season7/argos/closing/check.js
```

To validate only the archived study, run node season7/argos/closing/check.js.
