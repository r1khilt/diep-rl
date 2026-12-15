# Breakwater

Breakwater takes over from Tidal when the camera shows a nearby Spread
Shot rival under full-rate input. It retains Tidal's 33-point allocation.
It observes only the delivered frames and public map size. The controller
receives no seed, seat, opponent label, physics settings or private state.

## Decision

[Timing](fan.js) uses the rival's last observed body location to recognize
new central shots. A decaying vote estimates where those shots land in
the 16-tick release cycle. Lock expires after 38 ticks without a sighting.
Near the muzzle, observed angles update a separate estimate for each
staggered pair of wings.

[Projection](field.js) associates visible shots in world coordinates and
estimates the speed of new releases. It adds likely future center shots
and forward-facing wings for both players, including the opposite wing
of the first two pairs. The shot already queued uses our actual previous
command. Our next aim choice stays open. The default emission window is
10 ticks. Each shot follows nominal drag for up to 23 ticks. An overlap
spends capacity on both projectiles in time order. Only overlaps observed
at the current time carry over into the next prediction.

[Planning](plan.js) compares eight acceleration directions and coasting
for both players. It estimates rival dodge probabilities from residual
danger, momentum and walls. At each firing time it scores the existing
aim and nine offsets around a projected target. The planner trades
expected hits against absorption by opposing rounds and interception
of likely threats. Some variants add bearings that directly intercept
an incoming shot, estimate rival acceleration and adjust the steering
cost after selecting a defensive shot. Movement also responds to the
balance of pressure between players, preferred distance and orbit.

The [Safe policy](safe.json) increases preferred distance to 370 pixels
and interception weight to 2.6. [SafeStill](safe-still.json) disables
only future emissions. It retains visible shot projection, both movement
models, the same spacing and the same aim planner. Tidal remains the
fallback when tracking or delivery is unsuitable.

These estimates omit scatter, exact rival commands and many off-axis
wings. Future shots receive reduced weight. The selected shot is scored
against the existing contact forecast, without rerunning later contacts
under each alternative. Nominal timing can drift under altered reload.
Camera association can confuse identical projectiles or miss an impact.
Results concern this offline simulator.

## Forecast check

[Eight independent traces](predictions.json) compare the forecast from
unmodified Tidal play with later frames against Tidal and Cover. There
are four starts per rival, up to 650 ticks per start. A match requires
the same color and radius within 12 camera pixels. Matching is nearest
neighbor, so one visible projectile may satisfy multiple predictions.
Missing, obscured and destroyed shots count as misses. Repeated forecasts
of the same shot are correlated.

| Rival | Ticks before launch | At launch | Four ticks into flight |
| --- | --- | --- | --- |
| Tidal | 1–2 | 1,393 / 1,402 | 641 / 1,390 |
| Tidal | 3–5 | 1,960 / 2,088 | 763 / 2,070 |
| Tidal | 6–10 | 1,654 / 3,412 | 759 / 3,382 |
| Cover | 1–2 | 1,186 / 1,204 | 548 / 1,192 |
| Cover | 3–5 | 1,710 / 1,795 | 735 / 1,777 |
| Cover | 6–10 | 1,662 / 2,926 | 824 / 2,886 |

Short-horizon releases were easy to locate. Errors grew substantially
during flight. The comparison with SafeStill tests whether the remaining
signal helps against these two rivals.

## Development

The [development games](development.json) include 96 control games
and screens of 132, 120 and 280 games. Each screen used different
starts and both seats against Tidal and Cover, with a 1,500-tick cap.
Gate led the first screen at 8 wins, 1 loss and 3 draws, then fell
to 5–7–12 on the second. Safe finished the second screen at 12–7–5.
The last screen compared Safe and Sweep against the parent policy
and their own versions with future emissions disabled.

| Policy | Against Tidal | Against Cover | Total wins–losses–draws |
| --- | --- | --- | --- |
| Tidal | 10–10–8 | 7–5–16 | 17–15–24 |
| Sweep | 10–11–7 | 12–11–5 | 22–22–12 |
| SweepStill | 14–8–6 | 7–12–9 | 21–20–15 |
| Safe | 15–5–8 | 13–7–8 | 28–12–16 |
| SafeStill | 17–5–6 | 12–6–10 | 29–11–16 |

These games selected Safe and its ablation for the fresh comparison.

## Fresh standard comparison

The [confirmation block](confirmation.json) used 32 new starts per opponent,
both seats and a 1,500-tick cap. All 384 games completed, including
459,871 simulated ticks in 111 seconds on three local workers.

| Controller | Against Tidal | Against Cover | Total | Score | Paired gain vs Tidal, 95% interval |
| --- | --- | --- | --- | ---: | --- |
| Tidal | 18–18–28 | 15–20–29 | 33–38–57 | 48.05% | Reference |
| Safe | 38–13–13 | 24–17–23 | 62–30–36 | 62.50% | +14.45 pp [+7.03, +21.88] |
| SafeStill | 34–15–15 | 32–13–19 | 66–28–34 | 64.84% | +16.80 pp [+8.98, +25.00] |

Head-to-head, Safe scored 69.53% against Tidal [60.16%, 78.91%]
and 55.47% against Cover [46.09%, 64.84%]. SafeStill scored 64.84%
against each rival. Across both rivals, Safe turned 30 Tidal draws
and 17 Tidal losses into wins. It lost 10 games that Tidal had won
and 8 games that Tidal had drawn. The overall loss rate fell by 6.25
percentage points, with an interval of [−14.84, +2.34] points.

Adding future emissions to SafeStill changed the score by −2.34 points
[−12.50, +7.42]. The data support the controller as a whole in these
standard starts. They leave the incremental value of future emissions
unresolved. Both candidates merit independent testing on more rivals.
Intervals refer to individual comparisons and omit selection uncertainty.

## Transfer

A [240-game check](transfer.json) used eight fresh starts per row in
both seats. All games had the same 1,500-tick cap.

| Rival and condition | Tidal | Safe | SafeStill |
| --- | --- | --- | --- |
| Tidal, arena | 6–6–4 | 8–5–3 | 6–7–3 |
| Tidal, open | 3–3–10 | 9–1–6 | 11–0–5 |
| Tidal, perturbed physics | 4–4–8 | 4–9–3 | 2–6–8 |
| Duelist, standard | 7–5–4 | 9–6–1 | 8–7–1 |
| Flow, standard | 3–7–6 | 6–3–7 | 6–5–5 |

Against Tidal both variants scored 56.25% across the three altered
conditions. Gains in open play coexisted with losses under perturbed
physics. Safe's paired gain was +6.25 points [−4.17, +17.71].
Against Duelist and Flow its gain was +12.50 points [−3.13, +28.13].
These small blocks leave transfer uncertain. The failure under perturbed
physics warrants checking sensitivity to release timing and projectile
speed before considering broad deployment.

## Local pilot

The [mixed search](pilot.json) completed 360 games in 100 seconds
on three workers, covering 449,399 simulated ticks. Three rounds of
screening and independent rechecks consumed 216 games. The
[finalist](local.json) kept Tidal steering, set the release window to
two ticks and allowed direct interception angles. A separate 144-game
evaluation used four starts per rival and condition in both seats.

| Policy | Wins–losses–draws | Score |
| --- | --- | ---: |
| Tidal | 10–14–24 | 45.83% |
| Trained | 12–15–21 | 46.88% |
| Trained with visible shots only | 21–11–16 | 60.42% |

The trained controller's gain over Tidal was +1.04 points
[−7.29, +10.42]. Turning on the two-tick release forecast cost
13.54 points [−23.96, −3.13] relative to its matched control. This
short search did not establish a stronger trained policy. The control
was evaluated after selection and would need a fresh test of its own.

## Decision cost

[Timing](cost.json) replays four identical 750-frame streams from
Tidal against Tidal and Cover without advancing the simulator. After
warmup each policy ran eight times in rotating order. Figures are
microseconds per decision on this machine. CPU includes measurement
overhead and garbage collection. The median run uses the upper middle
observation. Wall percentiles pool all 24,000 timed frames per policy.

| Controller | Median run CPU | Median wall | 95th percentile wall |
| --- | ---: | ---: | ---: |
| Tidal | 53.9 | 52.7 | 85.2 |
| SafeStill | 64.4 | 57.0 | 106.3 |
| Safe | 63.7 | 57.6 | 112.5 |
| Shield | 63.7 | 57.6 | 111.8 |

## Reproduction

Run from `rikhil/` with the simulator built. Output files go to
`runs/s7/`. The report retains both seats and reconstructs the schedule
from each stored block. Every draw earns half a point. A health lead at
timeout has no effect. Intervals are percentile intervals from 4,000
resamples of whole starts within each rival and condition.

```sh
export S4_MAX_WORKERS=3
node --test test/breakwater.test.js
node season7/breakwater/diagnose.js
node season7/breakwater/cost.js breakwater-cost Tidal,SafeStill,Safe,Shield
node season7/breakwater/evaluate.js breakwater-control 1020000000 6 Tidal,Cover,Duelist,Flow standard Tidal,Cover
node season7/breakwater/evaluate.js breakwater-screen 1020010000 3
node season7/breakwater/evaluate.js breakwater-second 1020030000 6 Tidal,Aim,Gate,Sweep,Safe
node season7/breakwater/evaluate.js breakwater-third 1020040000 14 Tidal,SafeStill,Safe,SweepStill,Sweep
node season7/breakwater/evaluate.js breakwater-confirm 1020050000 32 Tidal,SafeStill,Safe
node season7/breakwater/report.js breakwater-confirm Safe
node season7/breakwater/evaluate.js breakwater-modes 1020060000 8 Tidal,SafeStill,Safe arena,open,physics Tidal
node season7/breakwater/evaluate.js breakwater-rivals 1020070000 8 Tidal,SafeStill,Safe standard Duelist,Flow
node season7/breakwater/config.js breakwater-smoke 1021100000 smoke mixed
node season7/breakwater/train.js breakwater-smoke
node season7/breakwater/config.js breakwater-pilot 1021000000 pilot mixed
node season7/breakwater/train.js breakwater-pilot
node season7/breakwater/report.js breakwater-pilot Trained
```

## Search recipes

[Configuration](config.js) embeds the seed policies and rivals into a
single input for [training](train.js). The search changes controller
parameters and can switch between steering and aim-only policies.
It ranks by wins minus 1.10 times losses. The safe family puts 1.65
times the weight on losses and adds Duelist and Flow to training.
Each proposal sees the same schedule in both seats. The finalists
face new starts, with one slot reserved for the previous winner.
The final panel uses separate starts from a reserved offset of 50,000.
It compares Tidal, the trained policy and a matched control toggling
future emissions. Checkpoints include the best parameters and cumulative
game counts. A `runs/s7/STOP` file stops work at batch boundaries.

The full recipe screens 40 candidates on 10 starts, then six on 24
fresh starts. There are up to 63 generations, with a soft stop after
2,900 seconds of pool time. The final evaluation uses 40 starts per
rival and condition across six blocks and three policies. The maximum
is 68,544 search games and 1,440 evaluation games per run. These are
capacity limits. Only completed game counts establish actual usage.

| Family | Example base seed | Constraint |
| --- | ---: | --- |
| mixed | 1022000000 | Aim and movement |
| safe | 1022100000 | Higher loss penalty and more rivals |
| short | 1022200000 | Forecast 1–5 ticks of releases |
| clear | 1022300000 | Visible shots only, control adds 10 ticks |
| aim | 1022400000 | Freeze Tidal steering |
| sweep | 1022500000 | Always use new steering |

Example to generate one full input locally and execute it on a dedicated
14-worker host with the simulator built and the input transferred.

```sh
node season7/breakwater/config.js breakwater-safe 1022100000 full safe
S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/breakwater/train.js breakwater-safe runs/s7/breakwater-safe-in.json
```
