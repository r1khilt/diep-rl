# Swell

[Ribbon](ribbon.json) wraps the frozen [Helm](../ripple/helm.json).
Helm's normal movement gate rejects both steady two-tick sampling and
irregularly delivered frames. Ribbon separates the two cases. It returns
Helm's action on ordinary one-tick frames. Delayed overrides require a
visible Spread Shot fan, firing evidence and at least 70 elapsed ticks.

## Observation and timing

The only inputs are the rounded camera, public map side and own build.
The controller stores previous commands and camera observations. It has
no simulator identifier, profile label, seed, opponent identity, private
health, or clock outside the observed frames. Repeated frames give the
cached command without advancing the tracker.

- [Timing](clock.js) uses the Phase estimator for volley offsets and
  possible firing periods. A series of six two-tick gaps establishes
  regular sampling. A different gap ends that classification. Each
  steady command controls two possible release ticks. For example, a
  release two or three ticks after the center belongs to the same
  command. The first visible center supplies a prior on the queue delay.
- On uneven observations the estimator compares the visible firing
  directions with recent commands. It uses the weighted elapsed time of
  compatible commands. Ribbon keeps Helm's existing Phase aim under this
  timing and uses the inferred delay to adjust movement.
- [Tracking](track.js) associates equal colors and sizes in world
  coordinates. Candidate links are sorted by error relative to the
  previous velocity projection. Each observation is used at most once.
  The displacement is divided by the elapsed **camera ticks**, then
  adjusted for drag across the gap. Newly visible rounds near either
  body get a tentative radial velocity. Long gaps reset associations.
- Helm's 18-tick projection supplies remaining pellet capacity. A matched
  pellet carries only the estimated cost through the tick before the
  new image. The previous movement command shifts expected own velocity
  over the estimated queue interval. Helm's route scoring then compares
  nine directions and permits a short push when outgoing pressure leads.
  Ribbon additionally corrects aim on steady release windows.

[Diagnostics](diagnose.js) score predictions against the next image
before assigning its tracks. On four Helm mirror starts per condition,
21,165 of 21,852 projections (96.9%) in the steady approximation and
24,134 of 24,582 (98.2%) under jitter had a compatible pellet within
12 pixels. Reusing the previous position yielded 401 and 255 matches.
The diagnostic counts disappearances as misses. Nearby shots can be
confused, and no private object identifier is used. The firing group
matched 595 of 599 and 541 of 578 classified releases respectively
when a previous estimated release fell within one tick. These checks
measure short-term visual agreement. They do not measure hit rate.

## Development

All records below are wins, losses and draws. The primary simulator
used a 1,500-tick limit, two seats and a common schedule for each
candidate. Its arrival profile uses a larger map with shapes and two
ticks between commands, with two ticks of input delay. Lag uses a
smaller arena with one tick each of nominal input and view delay plus
jitter. Map, shape and transport differences make the two profiles
distinct benchmarks.

On three initial starts per profile per rival against Summit, Sparrow
and Bolt, Helm, Summit and Surge produced identical game records,
including health, damage and duration. Each went 10–8–0 on arrival and
14–2–2 on lag. The next screen used two disjoint starts per rival per
profile. The separate native screen used three more per rival.

| Variant | Arrival | Lag | Native |
| --- | ---: | ---: | ---: |
| Helm | 6–6–0 | 9–3–0 | 11–7–0 |
| Swell, movement only | 9–2–1 | 10–1–1 | 15–3–0 |
| Guide, movement and aim | 11–0–1 | 10–2–0 | |
| Sight, aim only | 7–5–0 | 10–1–1 | |
| Fast, shorter range | 10–2–0 | 11–1–0 | 14–4–0 |
| Chase | 8–4–0 | 10–2–0 | |
| Aim | 5–7–0 | 6–6–0 | |
| Drift | 7–4–1 | 9–3–0 | |
| Still | 9–2–1 | 9–2–1 | |
| Ribbon | | | 15–3–0 |

Ribbon fixed Guide on stable frames and Swell on irregular ones before
the independent comparisons. Blind disables collision spending while
retaining the same motion and timing parameters. Fast was the second
primary finalist. Unfilled cells indicate unplayed comparisons.

## Primary confirmation

The [fresh primary comparison](primary-results.json) added Echo to the
three development rivals. Each rival had four starts per mode and both
seats. Half a point is awarded per draw. Paired intervals use 4,000
resamples of starting seeds with the two seats kept together.

| Profile | Helm | Ribbon | Fast |
| --- | ---: | ---: | ---: |
| Arrival | 18–14–0 | **28–4–0** | 19–13–0 |
| Lag | 23–3–6 | 28–4–0 | **31–1–0** |

On steady two-tick observations Ribbon gained 31.25 percentage points
over Helm [15.63, 46.88]. Under jitter the gain was 6.25 points
[−4.69, 17.19]. It added one loss. Fast gained 15.63 points over
Helm on jitter [6.25, 26.56]. The difference between Fast and Ribbon
under jitter was inconclusive at +9.38 points [−3.13, 21.88]. The
primary profiles use different arena sizes. The benefit from a shorter
range could be related to the map as well as the cadence.

## Native confirmation

On [24 fresh starts](native-results.json), Ribbon scored **85.42%**
and Helm 60.42%. Both seats of every start were kept together for
4,000 paired bootstrap draws. The score difference was +25.00
percentage points, with a 95% interval of +14.58 to +35.42. Ribbon
reversed 13 of Helm's 19 losses and gave up one of its 29 wins.

| Rival | Helm | Blind | Swell | Ribbon |
| --- | ---: | ---: | ---: | ---: |
| Summit | 6–6–0 | 7–5–0 | 9–3–0 | 8–4–0 |
| Sparrow | 7–5–0 | 9–3–0 | 9–3–0 | 10–2–0 |
| Bolt | 7–5–0 | 7–4–1 | 11–1–0 | 11–1–0 |
| Echo | 9–3–0 | 10–2–0 | 11–1–0 | 12–0–0 |
| Total | 29–19–0 | 33–14–1 | 40–8–0 | **41–7–0** |

Ribbon gained 15.63 points over Blind [6.25, 26.04]. The improvement
over Swell was just 2.08 points [−8.33, 12.50]. The measured advantage
mainly came from movement with collision estimates. The extra aiming
correction has no clear independent benefit here. All opponents play
Spread Shot and the sibling benchmark does not model live network play.

## Direct Summit checks

Two additional 24-start comparisons isolated the strongest mirror from
the other rivals. Against Summit on the [native two-tick camera](steady-results.json),
Helm went 24–24–0 and Ribbon 35–13–0. The improvement was 22.92
points [12.50, 33.33]. On the [primary jitter profile](jitter-results.json),
Helm went 16–16–16, Ribbon 39–9–0 and Fast 32–16–0. Ribbon gained
31.25 points [20.83, 39.58] over Helm. Its 14.58-point advantage over
Fast [0, 29.17] went in the opposite direction from the four-rival
comparison. This supports keeping Ribbon as the frozen candidate.

## Reproduce

Run from `rikhil/`. The [native comparison](native.js) uses the
[fairness runner](../fairness/round.js), two independent camera
controllers, default camera flags and isolated setup streams. The
sibling simulator provides its own two-tick command queues and game
loop. The harness validates loadouts and decision counts and checks
positions and map side across seats and policies. Each rival uses its
own consecutive starting seeds. The native limit is 2,250 ticks.

```sh
S4_MAX_WORKERS=2 node --test test/swell.test.js
node season7/swell/diagnose.js
S4_MAX_WORKERS=2 node season7/swell/evaluate.js swell-controls 940510000 3 Helm,Summit,Surge Summit,Sparrow,Bolt arrival,lag
S4_MAX_WORKERS=2 node season7/swell/evaluate.js swell-pilot 940520000 2 Helm,Swell,Guide,Sight,Fast,Chase,Aim,Drift,Still Summit,Sparrow,Bolt arrival,lag
S4_MAX_WORKERS=2 node season7/swell/native.js swell-native-screen 941500000 3 Helm,Ribbon,Swell,Fast Summit,Sparrow,Bolt
S4_MAX_WORKERS=2 node season7/swell/native.js swell-native-confirm 941600000 6 Helm,Ribbon,Swell,Blind Summit,Sparrow,Bolt,Echo
S4_MAX_WORKERS=2 node season7/swell/evaluate.js swell-confirm 940600000 4 Helm,Ribbon,Fast Summit,Sparrow,Bolt,Echo arrival,lag
S4_MAX_WORKERS=2 node season7/swell/evaluate.js swell-jitter 940700000 24 Helm,Ribbon,Fast Summit lag
S4_MAX_WORKERS=2 node season7/swell/native.js swell-steady 941700000 24 Helm,Ribbon Summit
node season7/swell/report.js swell-native-confirm
node season7/swell/report.js swell-confirm
node season7/swell/report.js swell-jitter
node season7/swell/report.js swell-steady
```
