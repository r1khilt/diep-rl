# Squint

Squint is a camera-only aiming extension for [Northstar](../../models/northstar.json)
in offline Spread Shot duels. It estimates where the rival will be when one
of the staggered shots crosses the rival's current lane. Movement, firing and
non-target decisions stay with Northstar. The standalone [adapter](games.js)
removes the new weights before instantiating the frozen pilot. It then applies
Squint as the outermost controller.

```js
import {read} from './season6/common.js'
import {adapter} from './season7/squint/games.js'
const net=read('season7/squint/network.json')
const weights={...read('models/northstar.json'),squint:{mode:'learned',net}}
const act=adapter(weights,3000)
```

## Learning from delayed frames

Every training game uses Northstar's original actions. The recorder has
access to the same delivered frames and remembers its own decisions.
No real latency, loss mask, rival identity, server state, seed or opponent
input reaches the policy. The [runner](games.js) uses the existing
[stress receiver](../transfer/stress.js), including ordered packet
coalescing and no new packet on a missed observation. The game loop uses
terminal health only to stop and adjudicate the game.

* [Timing](vision.js) uses Drift's delayed command matching when arrivals
  are uneven. Its most probable release group and the fraction of the
  total weight on that group give an estimated delay and confidence.
  At a regular two-tick cadence, Swell's timer finds which of two adjacent
  ticks can release a shot. With regular one-tick delivery, a sufficiently
  supported offset of 3 to 10 ticks from the opening can activate a fixed
  delay estimate. Normal offset 2 is left alone. All modes require a
  currently visible recognized Spread Shot rival and 56 elapsed ticks.
* The motion estimate advances the pilot using its recent issued commands,
  nominal acceleration and drag. It projects the rival under drag until
  nominal shot travel reaches the projected position. This ignores small
  launch and recoil corrections. A prediction covers at most 52 ticks.
* Thirty-six signed bytes capture range, crossing time, estimated delay,
  confidence, both velocities, four movement histories, recent acceleration,
  wall proximity, visible pressure on both players, earlier outgoing pressure
  and arena orientation. Swell's association and Ripple's partial collision
  forecast estimate the pressure from surviving visible pellets.
* A label measures the rival's later transverse displacement from the
  projected crossing in world coordinates. When an exact frame is absent,
  two later-available samples bracketing the crossing can supply a linear
  interpolation. A gap above five ticks, loss of recognition or a missing
  rival discards all pending labels. No interpolation enters inference.
* The [fit](learn.py) reuses Intercept's reflected 36–48–32–17 architecture,
  quantized data format and optimizer with a new feature set and new weights.
  It predicts a distribution over 17 signed transverse bins. Bin width grows
  with crossing time. Each successive group of 128 starts has 80 for fitting,
  then 16 each for validation, calibration and testing. Both seats and all
  predictions from a game stay in one split.
* The [aim selector](aim.js) scores the pilot bearing and 13 lateral shifts
  by expected overlap with the projected disk. It estimates contact losses
  to visible shots and rewards intercepting those approaching the pilot.
  A small preference for the original command limits unnecessary changes.
  Coast replaces the distribution with a point at zero. Pure retains the
  fitted distribution and removes both contact adjustments.

## Forecast diagnostic

The [pilot](training.json) gathered 78,321 labels from 100,666 eligible
decisions in 512 games and 279,148 simulation ticks. Northstar, Tidal,
SafeStill and Cover each faced the recorder on both sides. The split
contained 50,771 training, 8,671 validation, 10,253 calibration and 8,626
test labels. Epoch 7 of 24 had the best validation loss. A fitted temperature
of 1.025 gave test negative log likelihood 2.209 against 2.532 for a
symmetric empirical prior. Test calibration error was 1.96% in ten bins.

| Held predictions | Labels | Interpolated | Learned | Coast | Linear lead | Northstar |
|---|---:|---:|---:|---:|---:|---:|
| Half cadence | 2,266 | 1,126 | 60.50% | 34.82% | 35.30% | 29.57% |
| Short jitter | 3,739 | 1,347 | 60.76% | 39.34% | 36.83% | 34.82% |
| Jitter | 2,209 | 1,119 | 62.38% | 44.00% | 39.47% | 40.97% |
| Bursts | 412 | 209 | 56.80% | 59.95% | 48.54% | 47.57% |
| All | 8,626 | 3,801 | 60.92% | 40.33% | 37.67% | 35.62% |

These are [geometric overlaps](diagnose.js) against the later observed
transverse residual on the recorded pilot trajectory. Each estimate assumes
the inferred release group, ignores scatter and contacts, and cannot account
for the target reacting differently to a changed aim. Linear lead extrapolates
the measured transverse velocity past the drag-only prediction. Nearby
predictions are correlated. Of 11,608 eligible burst observations only
3,135 supplied labels across all splits. The low coverage and weaker result
than coasting on that subset make long interruptions an important limitation.

## Paired games

All starts are centered in a 3,000-unit arena. Each condition and opponent
has a separate block of starts. Each policy plays both seats of every start.
A knockout earns one point, a draw half and a loss zero, with no health
tiebreaker. The [report](../drift/report.js) resamples paired starts 4,000
times within opponent and condition. Intervals apply to a single comparison.
Multiplayer and live service performance remain untested.

The [screen](screen.json) used 24 fresh starts against Northstar and Cover,
two per condition and rival, with a 1,050-tick cap. Conditions were half
cadence, short jitter, jitter, bursts, fixed delay and isolated loss.
Squint went 40–4–4, Coast 22–18–8, Pure 35–8–5 and Northstar 23–15–10.
Squint's 87.50% score was 29.17 points above Northstar. The measured
9.38-point gain over Pure had a paired interval of −1.04 to +19.79 points.
Only two starts per cell make this a development check.

The [independent panel](confirmation.json) used 128 disjoint starts,
four per condition and opponent. Each of the three policies played 256
games with a 1,500-tick cap. These four opponent files were excluded from
training and screening. Some share fallback behavior, as checked below.

| Opponent | Squint W–L–D | Coast W–L–D | Northstar W–L–D | Gain over Northstar |
|---|---:|---:|---:|---:|
| Blend | 48–15–1 | 26–32–6 | 35–27–2 | +19.53 pp |
| Apex | 50–12–2 | 42–16–6 | 34–23–7 | +21.09 pp |
| Duelist | 60–3–1 | 50–12–2 | 37–18–9 | +29.69 pp |
| Echo | 61–2–1 | 58–4–2 | 61–2–1 | 0.00 pp |
| Total | 219–32–5 | 176–64–16 | 167–70–19 | +17.58 pp |

**Squint scored 86.52%**, with a paired gain of 17.58 percentage points
over Northstar (95% interval 12.70 to 22.85) and 14.65 over Coast
(9.38 to 19.92). It changed 41,612 of 49,352 eligible decisions.
The largest improvements occurred on regular half cadence, isolated frame
loss and fixed delay. Excluding fixed delay still yields +14.51 points
against Northstar (8.71 to 20.31).

| Input / view / jitter in ticks | Sampling | Squint W–L–D | Northstar W–L–D | Gain |
|---|---|---:|---:|---:|
| 2 / 0 / 0 | Every other tick | 30–2–0 | 21–11–0 | +28.13 pp |
| 1 / 1 / 1 | Short jitter | 25–4–3 | 24–8–0 | +7.81 pp |
| 2 / 2 / 2 | Jitter | 28–4–0 | 25–7–0 | +9.38 pp |
| 2 / 2 / 2 | 20% loss in bursts of four | 24–8–0 | 22–10–0 | +6.25 pp |
| 2 / 2 / 0 | Fixed delay | 32–0–0 | 11–4–17 | +39.06 pp |
| 2 / 2 / 0 | 20% isolated loss | 30–2–0 | 21–11–0 | +28.13 pp |
| 3 / 1 / 1 | 8% loss in pairs | 27–5–0 | 22–10–0 | +15.63 pp |
| 2 / 0 / 0 | Every other tick and 8% loss in pairs | 23–7–2 | 21–9–2 | +6.25 pp |

In the [negative controls](controls.json), 22 paired games against clean
Spread Shot rivals or delayed non-target classes had zero aim changes.
All 22 also matched Northstar's terminal health, outcomes and durations.

A further 128 control games compared eight rival files against Northstar
on one common start in both seats per condition. Apex and Duelist produced
the same final health, outcome and game length across all eight conditions.
Both matched Cover in seven. SafeStill matched Tidal in every condition.
That limits how many distinct behaviors these names represent. Removing
Duelist leaves a gain of 13.54 points over Northstar (7.55 to 19.53).
Restricting the panel to Blend and Echo leaves +9.77 points (3.52 to
16.02). Matching terminal signatures alone cannot prove two policies
are identical. These checks were chosen after inspecting the results.

## Additional opponents with different timing and movement

The [follow-up](challenge.json) changes Drift's fan settings on the same
Northstar base. Each of five irregular delivery profiles produced four
different pairs of terminal signatures in 40 common-start control games.
The scored games used 120 fresh starts with both seats, six starts per
opponent and profile. No weights or selection parameters changed.

| Rival | Squint W–L–D | Northstar W–L–D | Paired gain |
|---|---:|---:|---:|
| Northstar | 37–21–2 | 29–29–2 | +13.33 pp |
| Rush | 51–9–0 | 57–2–1 | −10.83 pp |
| Retreat | 42–18–0 | 36–23–1 | +9.17 pp |
| Clock | 41–18–1 | 36–24–0 | +9.17 pp |
| Total | 171–66–3 | 158–78–4 | +5.21 pp |

Squint scored 71.88% against Northstar's 66.67%. The paired interval
for the difference was −0.63 to +10.63 points. Against Northstar itself
the gain was 13.33 points (3.33 to 22.50). Rush reversed the pattern,
with a 10.83-point loss (−18.33 to −3.33). The largest gain came from
isolated frame loss at +22.92 points, with a decline of 11.46 points
in bursts. This follow-up checks fewer profiles than the first panel.
Its interval includes zero. Generalizing to frequent long gaps and
aggressive pursuit remains uncertain.

The archived pilot comprises 512 collection games, 192 screening games,
768 confirmation games, 172 controls and 520 follow-up games. Together
they cover 2,164 physical games and 1,203,082 simulation ticks. These
counts exclude smoke checks, unit tests and the separate scale recipe.

## Reproduce

Run from `rikhil/` with the simulator dependencies, Node, Python, NumPy
and CPU PyTorch installed. Use the checked-in network for exact policy replay.
Refitting can vary between platforms. All generated files go in `runs/s7/`.

```sh
export S4_MAX_WORKERS=3
cfg=runs/s7/squint-pilot-in.json
fit=runs/s7/squint-fit.json
node season7/squint/config.js squint-pilot-in 1280100000 256 850
node season7/squint/shard.js squint-pilot "$cfg" 0 256
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 python3 -B season7/squint/learn.py \
  squint-fit "$cfg" runs/s7/squint-pilot.json --threads 2
node season7/squint/diagnose.js squint-training "$fit" runs/s7/squint-pilot.json
node season7/squint/evaluate.js squint-screen "$cfg" "$fit" 1282000000 2 1050 \
  half,short,jitter,burst,fixed,loss Northstar,Cover Squint,Coast,Pure,Pilot
node season7/squint/evaluate.js squint-confirm "$cfg" "$fit" 1283000000 4 1500 \
  half,short,jitter,burst,fixed,loss,uneven,sparse Blend,Apex,Duelist,Echo Squint,Coast,Pilot
node season7/squint/controls.js squint-controls "$cfg" "$fit"
node season7/squint/challenge.js squint-challenge "$cfg" "$fit"
node season7/squint/evaluate.js report season7/squint/confirmation.json Squint
node --test test/squint.test.js
```

The separate [scale recipe](scale.sh) collects 8,192 games in eight shards
and evaluates four policies over 3,072 additional games. The input signature
ties shards to their config and frozen models. The loader rejects missing
starts, repeated seats or mismatched signatures. Shards may be computed in
parallel on separate hosts given identical config and runtime files. Gather
them in a single workspace for the fit, preserving their names.

```sh
S4_MAX_WORKERS=14 PYTHON=python3 bash season7/squint/scale.sh
```

See the [8,192-game scaled fit](../focus/README.md) for the larger network, paired outcomes and burst-loss regression.
