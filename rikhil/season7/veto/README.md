# Learning when to yield to Summit

[The Veto controller](index.js) can suppress one forward move from
[Helm](../ripple/README.md) or [Ribbon](../swell/README.md) and borrow
the underlying Summit movement for up to ten elapsed camera ticks. It
keeps the active pilot's firing command and aim. It ends the override
if the observed fan disappears or the camera cadence changes. No game
engine or counterfactual simulation runs inside the controller.

## Why use disagreements?

The [probe](probe.js) compared the instrumented controller with the
saved Ribbon action on 18 games. It checked both commands at each
decision. Six starts per condition faced Summit, Cover, local Duelist,
Sparrow, Echo and Fast. An explicit burst flag occurred on only 180 of
3,348 full-rate active frames. Swell's delayed controller does not
report a burst flag.

A candidate intervention requires the active pilot to move toward the
opponent with a normalized radial component above 0.15 and to exceed
Summit's inward component by more than 0.45. Opportunities are at least
56 elapsed ticks apart. Every probe game had a qualifying opportunity.

| Camera stream | Active frames | Different moves | Qualifying frames | Spaced opportunities |
| --- | ---: | ---: | ---: | ---: |
| Standard | 3,348 | 1,905 | 1,175 | 64 |
| Arrival | 1,417 | 851 | 351 | 46 |
| Lag | 828 | 499 | 280 | 27 |

[The adapter](view.js) wraps the same frozen Summit, Helm and Ribbon
controllers. The inner records are read before the evaluator appends
any adjudication fields. The 36 inputs consist of a bias, cadence
indicators, own visible health and damage history, elapsed time,
relative distance, both commanded headings, body velocities, wall
clearance, volley timing, lane pressure and the available internal
pilot estimates. No input identifies a simulator, seed, rival, seat,
or hidden opponent health. Cadence is inferred from camera observations.

## Training

[The training schedule](train.js) chooses the candidate index before
each pair of games. It uses the integer part of five times the square
of a uniform random draw so earlier decisions are more common. Both
games use the same start, seat, opponent and camera profile. One keeps
the pilot's movement and the other yields to Summit. Training checks
that the observed vectors, decision times and both health readings
are identical immediately before the branch. The health comparison
is a replay check outside the policy. If the candidate is never reached,
training checks the terminal records for agreement and skips the pair.

[The model](learn.js) regresses the paired change in terminal utility.
Wins score 1, draws 0 and losses −1.4 for training only. Targets are
half the difference between yielding and keeping the original action.
Every fit samples whole starting seeds with replacement so both seats
are kept together. Ridge regularization is 10 plus 0.035 times the
sample count, with one tenth of this penalty on the intercept.
At inference the mean predicted change minus 0.35 times the variation
across fits must exceed 0.02. This is a conservative heuristic. It
does not turn the predictions into calibrated confidence bounds.

At evaluation, the trained pilot considers each spaced opportunity
until one is accepted. Forced always accepts the first opportunity.
Ribbon is unchanged. All three play the identical holdout in both seats.
A non-intervening game must match Ribbon's outcome, duration and final
health. The score uses one point for a win and half for a draw. The
paired 95% intervals resample starts within profile 4,000 times.

## Local pilot

The two-worker pilot played 480 games and 460,117 ticks. Each of the
60 training decisions paired a baseline and one intervention. The
[labels](labels.json) had 11 improvements, 37 unchanged outcomes and 12
regressions. The local [checkpoint](local.json) uses 32 ridge fits.
The [holdout](outcomes.json) covers 60 new starts with both seats and
all three policies. Each profile uses two starts per opponent.

| Profile | Ribbon | Learned | Forced |
| --- | ---: | ---: | ---: |
| Standard | 11–2–11 | 13–4–7 | 14–3–7 |
| Arrival | 18–6–0 | 21–2–1 | 17–5–2 |
| Arena | 10–10–4 | 9–8–7 | 7–9–8 |
| Lag | 17–7–0 | 18–6–0 | 21–3–0 |
| Open | 9–4–11 | 8–4–12 | 12–0–12 |
| All | 65–29–26 | 69–24–27 | 71–20–29 |

Records are wins, losses and draws. The learned policy intervened in
111 of 120 games and the forced policy in all 120. The learned gain was
3.75 percentage points over Ribbon [−4.58, 12.08] and −2.50 relative
to Forced [−10.42, 5.83]. Overall, the pilot did not establish a benefit
from learning when to intervene. Its strongest comparison with Ribbon
was on arrival, +14.58 points [4.17, 27.08]. This is one of five small
profile comparisons.

### Independent native check

The [native harness](native.js) reuses the fairness runner with the
original camera flags, independent initialization streams, two ticks of
delay and a 2,250-tick limit. It checks map and placement equality
across pilots and seats. Four Spread Shot rivals are included, Summit,
Sparrow, Bolt and Echo. This check requires the sibling simulator.

On the [first 24 starts](native-results.json), Ribbon won 43 games,
Learned won 40 and Forced won 41. All other outcomes were losses.
Learned gave up three Ribbon wins and rescued none of its losses.
The difference from Ribbon was −6.25 points [−12.50, 0].

On [96 additional starts](native-large.json), Ribbon finished 166–25–1,
Learned 170–22–0 and Forced 169–23–0. Learned gained 1.82 points
[−2.60, 6.25] over Ribbon. Pooling the two native comparisons gives
Learned and Forced the same 210 wins and 30 losses each. Ribbon had
209 wins, 30 losses and one draw. The combined gain over Ribbon was
0.21 points [−3.54, 3.96]. The primary arrival advantage did not
transfer consistently. Ribbon remains the recommended controller.

## Reproduce

Run from `rikhil/`. The smoke test shortens the game for wiring checks.
The local pilot uses the full 1,500-tick limit.

```sh
node season7/veto/probe.js
node season7/veto/config.js veto-smoke 942700000 smoke mixed
S4_MAX_WORKERS=2 node season7/veto/train.js veto-smoke
node season7/veto/config.js veto-pilot 942600000 pilot mixed
S4_MAX_WORKERS=2 node season7/veto/train.js veto-pilot
node season7/veto/report.js veto-pilot
S4_MAX_WORKERS=2 node season7/veto/native.js veto-native 942800000 6 season7/veto/local.json
S4_MAX_WORKERS=2 node season7/veto/native.js veto-native-large 942850000 24 season7/veto/local.json
S4_MAX_WORKERS=2 node --test test/veto.test.js
```

## Dedicated training recipes

Create the input locally. Each self-contained recipe embeds the pilots,
opponents and schedule. The package entry is `veto/train`. Pass the
corresponding `runs/s7/veto-*-in.json` file when preparing the package.

```sh
node season7/veto/config.js veto-mixed 943500000 full mixed
node season7/veto/config.js veto-standard 944500000 full full
node season7/veto/config.js veto-sampled 945500000 full sampled
node season7/veto/config.js veto-jitter 946500000 full jitter
```

On a dedicated 14-CPU host, an example invocation is
`S4_DEDICATED=1 S4_MAX_WORKERS=14 node season7/veto/train.js veto-mixed`.
The training phase has a 3,000-second soft limit checked between
224-game batches. Then the model is fit and the complete holdout runs.
Elapsed time depends on throughput and is not a hard deadline.

| Recipe | Enabled by observed cadence | Maximum training games | Holdout games |
| --- | --- | ---: | ---: |
| Mixed | Full, stable, jitter | 72,000 | 3,600 |
| Standard | Full | 72,000 | 2,160 |
| Sampled | Stable | 72,000 | 720 |
| Jitter | Irregular | 72,000 | 720 |

Every run reserves a block of 100,000 seeds, with evaluation starting
at offset 50,000. Actual completed jobs, ticks and worker time are
recorded under `usage`. The `best` field stores the fitted policy before
evaluation. The report command exports the model and a compact paired
record from a completed checkpoint. The evaluation panel includes Echo
and Breach, which are absent from training. These are still related
Spread Shot policies, so extrapolation to other classes is limited.
