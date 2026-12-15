# Drift

Drift adapts Spread Shot aim and steering to uneven camera delivery.
Its parent [Beacon](../../models/beacon.json) stays active on every
frame. Drift receives the same delivered images and public arena size.
It cannot see the transport settings, real time, packet queue, seed,
seat, rival name or true simulation state.

## Estimating delay

The [online filter](filter.js) tracks the staggered fan of friendly
shots using the [existing geometric calibrator](../phase/lock.js).
A center shot or the angle between two simultaneous wings identifies
the group that just appeared. The bearing of the new shot or the
midpoint of the wings estimates the command's aim direction. Coordinates
are adjusted using recent camera motion.

At each release the filter compares that bearing with earlier commands
from two to sixteen camera ticks back. The stored aim points are in
world coordinates, accounting for camera displacement since issue.
Several commands can match. Each receives a fraction of a vote,
weighted by its angular error. Exponentially decayed histories track
delays overall and separately after a one-tick, two-tick or longer
gap in the delivered images. A broad prior around five ticks limits
overreaction to early observations.

The filter assigns weights to the groups likely to use the next
command. The [aim planner](index.js) combines compatible bearings,
giving nearby targets more room for error. Target extrapolation
includes the predicted delivery delay and shot travel time. For a
dense small-shot stream without a recent center shot the controller
also estimates offscreen direction using [Lookout](../lookout/index.js).
The Streamliner response can close distance while strafing. A visible
Spread Shot fan has its own settings. Other variants test
[defensive steering](dodge.js) with an estimated pending motion queue.

The intervention requires uneven intervals, three gaps longer than
one tick, at least 36 elapsed camera ticks and enough fan observations.
Fixed camera cadences are left to Beacon. Duplicate frames are inert.
Ambiguous bearings, missing releases, lost targets and sufficiently
long bursts can still produce incorrect timing. The detector can
also confuse similar streams of small rounds.

## Sensor experiment

The [diagnostic](diagnose.js) uses five starts per profile, with
650 ticks per start. It issues distinct, rotating aim angles against
an idle opponent. These markers identify the likely source command
of a visible release. They are only used by this diagnostic.
Measurements begin at camera tick 130. The marker angles repeat
after 17 ticks, so unusually long delays can alias. Normal play
often repeats similar angles and is harder to disambiguate.

| Profile | Identified releases | Mean observed delay | Estimated delay | Top group correct | Fixed five ticks | Either of top two |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Short jitter | 615 | 4.72 | 4.79 | 69.3% | 67.8% | 96.3% |
| Jitter | 505 | 7.86 | 7.55 | 54.9% | 18.6% | 84.4% |
| Frame loss | 775 | 6.25 | 6.16 | 97.5% | 67.6% | 99.0% |
| Burst loss and jitter | 403 | 8.55 | 8.17 | 40.9% | 13.9% | 73.2% |
| Uneven delay | 557 | 7.01 | 6.85 | 70.9% | 33.2% | 93.0% |

One of 404 visible releases during bursts had no unique match.
The intervention remained off for all 2,595 identified releases
in the clean, fixed-delay and regular half-rate samples. The
[raw counts](diagnostic.json) include all delay histograms.

## Game profiles

The [match runner](games.js) uses the existing ordered transport and
the camera-only [stress harness](../transfer/stress.js). A missing
sample sends no new command. The separate lag profile uses the league's
original duel loop, which holds commands between observations. Each
test uses a centered 3,000-unit arena and a 1,500-tick maximum unless
explicitly marked as a smoke check.

| Profile | Input delay | View delay | Jitter | Extra dropped frames |
| --- | ---: | ---: | ---: | --- |
| short | 1 | 1 | 1 | None |
| jitter | 2 | 2 | 2 | None |
| loss | 2 | 2 | 0 | 20% individually |
| burst | 2 | 2 | 2 | 20% in groups of four |
| uneven | 3 | 1 | 1 | 8% in pairs |
| clean | 0 | 0 | 0 | None |
| fixed | 2 | 2 | 0 | None |
| half | 2 | 0 | 0 | Regular two-tick sampling |
| lag | 1 | 1 | 1 | None |

Counts are wins, losses and draws. A draw scores half a point with
no health tiebreaker. Every rival and profile uses disjoint starts.
Policies face the same starts in both seats. [Intervals](report.js)
resample each start with both seats together 4,000 times, separately
within each rival and profile. Intervals refer to individual comparisons.

## Selection

All [development games](development.json) used Tidal and Direct.
The initial 100-game check showed that Beacon lost all ten burst
games against Direct. Three independent screens then compared controllers.

| Screen | Number of games | Finding |
| --- | ---: | --- |
| Initial | 504 | Sight kept Beacon steering and finished 25–11–0 against Beacon's 14–21–1. |
| Repeat | 720 | Wide went 28–12–0 against Direct. Hook went 26–13–1 against Tidal. |
| Defensive movement | 396 | Coastline went 24–11–1. Blend went 21–15–0. Beacon went 10–23–3. |

[Blend](blend.json) combines Wide's close strafe against small streams
and Hook's aim against Spread Shot. [Coastline](coastline.json)
uses Beacon's movement as a starting point. It matches visible rounds
across camera gaps, projects partial collisions, estimates motion under
recent pending inputs, then compares eight accelerations and coasting.
Each finalist has a control with the same movement and aim settings
but a fixed five-tick estimate for selecting which releases to target.
The [Coastline control](coastlinefixed.json) also fixes the motion
queue delay. The [Blend control](blendfixed.json) has no additional
movement queue.

Both finalists were frozen before testing on Cover and tuned Wild,
the two held-out opponents. Reported intervals
do not account for selecting among hypotheses.

## Independent rival comparison

[Confirmation](confirmation.json) used 10 fresh starts against each
of two held-out rivals in five profiles. Each of five policies played
both seats, totaling 1,000 games. Cover is Spread Shot. Stream is the
[tuned Wild Streamliner](../flank/wild.json).

| Policy | Cover | Stream | Combined | Score |
| --- | --- | --- | --- | ---: |
| Beacon | 51–48–1 | 19–80–1 | 70–128–2 | 35.50% |
| Blend | 63–35–2 | 57–42–1 | 120–77–3 | 60.75% |
| Blend fixed | 22–75–3 | 40–60–0 | 62–135–3 | 31.75% |
| Coastline | 61–34–5 | 73–19–8 | 134–53–13 | 70.25% |
| Coastline fixed | 27–71–2 | 44–36–20 | 71–107–22 | 41.00% |

Coastline gained 34.75 points over Beacon [27.25, 42.00], 29.25
points over its fixed control [21.00, 37.50] and 9.50 points over
Blend [2.00, 17.00]. The gain over Beacon was 12.00 points against
Cover [0.50, 23.50] and 57.50 points against Stream [47.50, 66.50].
Coastline converted 80 Beacon losses to wins and lost 14 games that
Beacon had won. The loss rate fell by 37.50 points [−45.00, −30.00].

| Profile | Beacon | Coastline | Score | Change vs Beacon, points |
| --- | --- | --- | ---: | --- |
| Short jitter | 16–22–2 | 33–3–4 | 87.50% | +45.00 [28.75, 60.00] |
| Jitter | 10–30–0 | 29–10–1 | 73.75% | +48.75 [28.75, 65.00] |
| Burst loss and jitter | 16–24–0 | 20–19–1 | 51.25% | +11.25 [−7.50, 31.25] |
| Frame loss | 18–22–0 | 28–8–4 | 75.00% | +30.00 [17.50, 43.75] |
| Uneven delay | 10–30–0 | 24–13–3 | 63.75% | +38.75 [22.50, 55.00] |

The burst result remains uncertain. The comparison establishes an
advantage over the specified five-tick control. It does not separate
all the contributions of the posterior, trajectory estimates and
new steering. The fixed control also changes how release groups are
weighted. These results concern the offline simulator.

## Movement comparison and league lag

[Sight](variants.js) uses Coastline's aim with Beacon's original
movement. The additional comparison tests whether the delay-aware
collision response and pending-command projection improve steering
as a unit. The [league lag check](lag.json) used 12 fresh starts
per rival in both seats, with the original duel runner.

| Opponent | Beacon | Sight | Coastline |
| --- | --- | --- | --- |
| Tidal | 12–12–0 | 10–13–1 | 17–7–0 |
| Direct | 9–12–3 | 17–7–0 | 20–2–2 |
| Cover | 20–4–0 | 18–5–1 | 15–9–0 |
| Stream | 7–16–1 | 19–5–0 | 20–1–3 |
| Flip | 12–12–0 | 13–11–0 | 18–6–0 |
| Total | 60–56–4 | 77–41–2 | 90–25–5 |

Coastline scored 77.08% [70.00%, 84.58%], an increase of 25.42
points over Beacon [15.83, 35.00] and 12.08 over Sight [2.92, 21.25].
Against Cover, Beacon did better on these 12 starts. The result
for this individual matchup was inconclusive.

A [second movement comparison](queue.json) used 12 new starts per
rival and condition against Cover and Stream, under jitter and bursts.
Coastline finished 62–28–6, Sight 46–50–0 and Beacon 25–70–1. The
gain over Sight was 19.79 points [9.90, 29.69]. It was larger against
Stream, at +35.42 [23.96, 46.88], than against Cover, at +4.17
[−12.50, 20.83]. Under bursts alone Coastline went 24–21–3,
up 25 points over Beacon [10.42, 38.54] and 13.54 over Sight
[−2.08, 29.17]. This supports a gain over the parent in a difficult
condition, though the absolute burst score remained near even.

## Control games

Both finalists matched Beacon's result, terminal health, game length
and timeout status in all [control games](controls.json). These
included 36 games per policy against Tidal and Direct on clean,
fixed-delay and stable two-tick input, plus 60 games per policy against
Factory, Skimmer, Overlord, Annihilator and Sprayer during jitter
and bursts. The control suite would not reveal a change against an
untested class or delivery pattern.

## Search recipe

The [input generator](config.js) embeds the baseline, the starting
policies and the rival roster. The [search](train.js) changes aim,
movement and timing parameters. The mixed family can change both
matchups. The fan and stream families train only one response and
leave the other to Beacon. Every proposal uses the same starts in
both seats within a round. A new set of starts compares the finalists,
including the prior winner after the first generation. Selection
maximizes wins minus 1.1 times losses.

The full recipe uses 40 candidates and ten starts, followed by six
finalists on 24 new starts. It stops after at most 72 rounds or when
a completed round takes cumulative simulation time past 2,850 seconds.
The final evaluation uses 32 fresh starts per rival and mode for
Beacon, the winner and its five-tick control. This allows up to
78,336 selection games and 1,920 evaluation games per run. These are
upper bounds. A local STOP marker in `runs/s7/` is checked between
batches. A smoke test limits each game to 180 ticks.

## Local pilot

The [mixed pilot](pilot.json) used three rounds of twelve proposals
and four finalists. It completed 240 training games and 180 evaluation
games, totaling 246,950 ticks in 55.4 seconds across three workers.
On 30 disjoint starts against Cover and tuned Wild, the [winner](local.json)
went 39–18–3, Beacon 22–38–0 and the five-tick control 20–35–5.
The winner scored 67.50% with an advantage of 30.83 points over
Beacon [20.00, 40.83]. Only three starts per profile and opponent
were used for this pilot.

On a [fresh common schedule](paired.json) of 80 starts against the same
two rivals across all five profiles, Coastline went 108–39–13 (71.56%)
and the trained pilot went 112–47–1 (70.31%). The paired change for
the trained pilot was −1.25 points [−8.75, 6.25]. Training did not
establish an improvement over Coastline. The trained policy recorded
more wins and more losses. Coastline remains the recommendation for
broader testing, with burst loss a specific unresolved weakness.

All local development, control, confirmation and pilot schedules total
4,396 games and 2,481,715 simulated ticks. These counts include the
shared control games. They exclude the 72 short smoke games and the
camera marker diagnostic.

## Reproduction

From `rikhil/` after simulator setup, all generated logs go to
`runs/s7/`. The final comparison and controls use no shared starts
with selection.

```sh
export S4_MAX_WORKERS=3
node --test test/drift.test.js
node season7/drift/diagnose.js
node season7/drift/evaluate.js drift-baseline 1230000000 5 Beacon short,jitter,burst,loss,lag Tidal,Direct
node season7/drift/evaluate.js drift-screen 1230010000 3 Beacon,Drift,Shift,Max,Soft,Fixed,Late,Lead,Dash,Drive,Orbit,Sight,Close,Stay short,jitter,burst Tidal,Direct
node season7/drift/evaluate.js drift-repeat 1230020000 5 Beacon,Sight,Sail,Wide,Dusk,Hook,Clamp,Coast,Wave short,jitter,burst,loss Tidal,Direct
node season7/drift/evaluate.js drift-nav 1230030000 3 Beacon,Blend,Swift,Waver,Duck,Roll,Coastline,Ebb,Cut,Snap,Crowd jitter,burst,loss Tidal,Direct
node season7/drift/evaluate.js drift-confirm 1230040000 10 Beacon,Blend,Coastline,BlendFixed,CoastlineFixed short,jitter,burst,loss,uneven Cover,Stream
node season7/drift/report.js drift-confirm Blend
node season7/drift/report.js drift-confirm Coastline
node season7/drift/evaluate.js drift-controls 1230050000 3 Beacon,Blend,Coastline clean,fixed,half Tidal,Direct
node season7/drift/evaluate.js drift-classes 1230060000 3 Beacon,Blend,Coastline jitter,burst Quay,Gale,Maple,Orbit,Sprayer
node season7/drift/evaluate.js drift-lag 1230070000 12 Beacon,Sight,Coastline lag Tidal,Direct,Cover,Stream,Flip
node season7/drift/evaluate.js drift-queue 1230080000 12 Beacon,Sight,Coastline jitter,burst Cover,Stream
node season7/drift/config.js drift-smoke 1231100000 smoke mixed
node season7/drift/train.js drift-smoke
node season7/drift/config.js drift-pilot 1231000000 pilot mixed
node season7/drift/train.js drift-pilot
node season7/drift/report.js drift-pilot Trained
node season7/drift/evaluate.js drift-paired 1230090000 8 Coastline,Trained short,jitter,burst,loss,uneven Cover,Stream runs/s7/drift-pilot.json
node season7/drift/report.js drift-paired Trained
```

To prepare three disjoint full recipes, generate the input locally.
Run each on its own dedicated host after transferring the corresponding
input JSON and simulator. Example for the mixed input follows.

```sh
node season7/drift/config.js drift-mixed 1232000000 full mixed
node season7/drift/config.js drift-fan 1232100000 full fan
node season7/drift/config.js drift-stream 1232200000 full stream
S4_MAX_WORKERS=14 node season7/drift/train.js drift-mixed runs/s7/drift-mixed-in.json
```
