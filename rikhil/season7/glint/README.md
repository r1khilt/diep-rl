# Glint

Glint targets long-range Ranger tactics in the primary offline simulator.
Its pilot is [Aurora](../../models/aurora.json) with the [guarded Lens
pilot](../lens/README.md) trained on Streamliner examples. Glint uses an
independent tracker and different fitted weights for the much sparser,
faster rounds in this matchup. The controller takes the delivered image,
the public map side and its own earlier actions. No opponent state, class
name, seed, profile or true server timing enters a decision.

The recommended pilot uses the aim-only option. Reuse the saved weights
with the standalone adapter below from inside `rikhil/`.

```js
import {read} from './season6/common.js'
import {adapter} from './season7/glint/games.js'
const lens={mode:'learned',net:read('season7/lens/network.json')}
const glint={mode:'learned',net:read('season7/glint/network.json'),steer:false}
const act=adapter({...read('models/aurora.json'),lens,glint},3000)
```

## Selecting the target

The initial [screen](screen.json) used the 43 Wild champions from
`runs/s7/wild7-summary.json` with Factory and Spread Shot excluded. That
leaves 42 [eligible policies](roster.json). Each faced the pilot in both
seats at one fresh start per mode. The initial 504 games covered standard,
open, lag, arrival, burst loss and half-rate delivery. The pilot went
403–79–22. Counts throughout are wins, losses and draws. The lowest scores
were 5–7–0 against Ranger and Octo Tank. Ranger had the clearest long-range
camera mismatch, with a wider field of view and preferred vertical
separation of about 673 camera units.

A [follow-up](ranger.json) on eight new starts per mode supported further
work on Ranger. The pilot went 48–48. It won 14 of 16 standard games,
10 open, eight lag, four arrival, zero burst and 12 half-rate games.
These two screens selected the target. All subsequent starts are disjoint.

## Locating a sparse source

The [observer](source.js) matches small numbers of red circles of radius
14 across up to seven elapsed camera ticks. It removes camera translation
before estimating speed and testing whether a round is approaching. The
detector requires a fast match above 35.8 camera units per tick and
disengages when the evidence is more than 125 ticks old. Small companion
rounds, non-circular shapes and large rounds exclude it for the rest of
the game. Assassin, Stalker and Sniper can produce a very similar trace.
The near-lookalike comparison measures this overlap directly.

For a newly linked round each candidate launch age from zero to 24 ticks
implies a different origin on the ray through its first and current
positions. The tracker compares the measured displacement over the track
to the travel expected under nominal drag. Further penalties discourage
origins beyond the arena boundary or incompatible with a recent visible
body or another recent launch. A soft weighting over ages estimates the
launch position and time. Recent launches supply a transverse motion
estimate. When a visible body leaves the viewport, its drag trajectory
gradually gives way to this reconstructed origin.

The [direct source check](source.json) used 36 unmodified pilot games.
Two trackers saw the same 65% crop while the pilot saw its complete
image. At 2,250 cropped-out positions with a body on the complete image,
the reconstructed source had a mean Euclidean error of 82.26 and mean
absolute transverse error of 25.87 camera units. A radial projection
using a fixed 740-unit range had errors of 123.63 and 53.00 respectively.
Both trackers retained the same body memory, gate and history rules.
These correlated observations check reconstruction when a reference is
available. Real offscreen positions remain unknown.

## Training

[Glint](index.js) reuses Lens's feature layout and delayed label recorder.
Examples capture the same frozen pilot trajectories with a full observer
and an auxiliary 65% crop. When a rival appears on the delivered camera
at the estimated crossing or within two ticks after it, the recorder
measures the displacement perpendicular to the predicted bearing. Missed
labels are discarded. No estimated hidden position becomes a label.
The prediction is learned on the existing Intercept 36–48–32–17 reflected
network with a separate fit and temperature calibration.

The [training record](training.json) covers 1,024 physical games and
291,658 ticks, equally divided over standard, arena, open, perturbed
physics, lag, arrival, burst and half-rate delivery. Both seats of a
start and all associated observations stay in a single split. In each
block of 128 starts the first 80 train the model, the next 16 select
the epoch, the next 16 calibrate it and the final 16 test it.

Of 144,078 eligible predictions, 56,082 yielded labels, including 4,834
natural reappearances and 22,504 artificial crops. The split yielded
37,121 training, 7,229 validation, 6,091 calibration and 5,641 test
examples. Epoch 6 of 24 gave the lowest validation loss. Test negative
log likelihood was 2.065 against 2.362 for the symmetric prior.

| Test subset | Labels | Learned | Coast | Linear lead | Original pilot |
|---|---:|---:|---:|---:|---:|
| Visible | 2,806 | 60.05% | 45.79% | 41.45% | 27.62% |
| Natural reappearance | 750 | 54.53% | 47.87% | 44.93% | 11.07% |
| Artificial crop | 2,085 | 41.97% | 35.11% | 38.56% | 26.47% |
| Total | 5,641 | 52.63% | 42.12% | 40.84% | 25.00% |

The [diagnostic](diagnose.js) compares geometric overlap on the estimated
travel path with the later observed transverse displacement. It ignores
projectile collisions, scatter, the rival's possible reaction to a different
aim and errors in the selected firing slot. The original pilot in the
crop diagnostic always used the full camera. The natural subset only
includes opponents that later returned to view.

## Controller options

Glint scores 13 angular offsets and the pilot's bearing against the fitted
distribution. It keeps the original command on a near tie. The optional
[route planner](policy.js) projects incoming rounds under drag and scores
nine movement choices for proximity risk, closing distance and lateral
motion. Relay synchronizes a lateral reversal to successive inferred
launches. It can divert a fan shot to meet an incoming round at an
estimated future overlap before it reaches the pilot. Aim retains every
movement and firing decision from the original pilot and only changes aim.

A [600-game development comparison](development.json) used five new
paired starts per mode in each of the six original conditions. Each
variant played 60 games capped at 1,250 ticks. Relay went 60–0,
Aim 59–1, Glint 57–3 and the pilot 28–32. Six other approaches went
55–5 to 58–2. This screen guided selection. It cannot establish whether
the one-game advantage of Relay is reproducible.

## Confirmation

All further games have a 1,500-tick cap and score a draw as half a win
without a health tiebreak. Every policy receives the same starts in both
seats. Conditions and opponents have disjoint seed blocks. The reported
95% intervals use 4,000 bootstrap resamples of paired starts separately
within each opponent and condition. They apply to individual comparisons.

The [near-lookalike check](near.json) used the Wild champions below, with
five starts per opponent and mode and 60 games per opponent and policy.

| Opponent | Original pilot | Relay | Aim |
|---|---:|---:|---:|
| Assassin | 38–22 | 58–2 | 60–0 |
| Stalker | 42–18 | 57–3 | 60–0 |
| Sniper | 47–13 | 55–5 | 59–1 |
| Predator | 32–28 | 32–28 | 32–28 |
| Hunter | 44–16 | 44–16 | 44–16 |

Each version changed an action in 180 of 300 games. The three pilots
had the same paired results against Hunter and Predator.

### Held Ranger variants

The [independent comparison](confirmation.json) used 128 fresh starts
across eight modes and four Ranger policies. Sprint moves faster and
reverses more often. Distant seeks greater vertical separation. Durable
has slower rounds and more health. Orbiting drops vertical separation
for a circular path. All use the Wild movement family. Their settings
were withheld from the fit and initial development comparison.

| Rival | Original pilot | Relay | Aim |
|---|---:|---:|---:|
| Sprint | 34–30–0 | 64–0–0 | 63–1–0 |
| Distant | 25–39–0 | 64–0–0 | 63–1–0 |
| Durable | 35–29–0 | 59–5–0 | 61–3–0 |
| Orbiting | 35–29–0 | 62–2–0 | 61–2–1 |
| All | 129–127–0 | 249–7–0 | 248–7–1 |

Relay gained 46.88 percentage points over the pilot (42.58 to 51.56).
Its difference from Aim was 0.20 points (−2.34 to 2.93). Aim scored
97.07%. During burst loss Aim went 29–2–1, Relay went 25–7–0 and the
original pilot lost all 32 games. On arrival Relay won all 32 games
while Aim went 28–4–0. The two options can trade places across modes.

The other controllers included plain Glint at 248–7–1, Bound at 246–10–0
and Bearing at 249–6–1. Bound keeps Relay's movement and contact
decisions with no learned correction. Bearing uses the simpler source
estimate with the fitted network. The forecast diagnostic shows an
improvement in position accuracy, but the paired games here do not
establish a gain in game score for either of those additions. Aim keeps
the existing pilot's steering, matched Relay closely and scored better
against near lookalikes.

### Fresh Wild Ranger and controls

A [second comparison](known.json) used 96 fresh starts against the
original Wild Ranger, 12 per mode. The pilot went 87–105 and Aim went
188–4 for a paired gain of 52.60 points (46.35 to 58.85). Relay also
went 188–4. These scores support the approach more clearly than the
individual contributions of each modeling choice.

| Change to Aim | Wins | Losses | Aim advantage in points |
|---|---:|---:|---:|
| Center uses the drag projection without the fitted correction | 189 | 3 | −0.52 (−2.60 to 1.56) |
| Radial uses a fixed range and bearing | 183 | 9 | +2.60 (−1.04 to 6.25) |
| Body uses the original aim when the rival is hidden | 128 | 64 | +31.25 (23.96 to 38.54) |

The clearest benefit was continuing to aim while the rival was out of
view. The fitted correction improved the offline forecast diagnostic,
but it did not establish an additional game-score advantage over Center.
No live-service or multiplayer performance is claimed.

### Detector audit

A [replay of the broad screen](repeat.json) with Aim went 433–46–25
compared with the pilot's 403–79–22. Aim changed an action in 141 games
spanning 15 of 42 classes. Multiple similar rounds can be mismatched as
one fast round, so this is a behavior detector with imperfect specificity.
Octo Tank improved from 5 points to 12 of 12, and Penta Shot improved by
5.5 points. Triplet, Booster and Triple Twin lost 1.5, 2 and 0.5 points
respectively. These are the same starts used to choose Ranger and only
one start per condition. They provide a regression screen. All inactive
games matched the original results, durations and final health exactly.

The archived pilot totals 6,352 physical games and 1,773,554 simulation
ticks including selection, collection, controls and replays. These counts
exclude smoke games, unit tests and the independent larger recipe.

### Delivery modes

Standard uses the 3,000-unit center layout. Open starts in a 4,000-unit
arena. Lag uses the league's one-tick input and view delay with one tick
of jitter. Arrival holds each command for two ticks with two ticks of
input delay in the league's larger shape arena. The four additional
stress profiles discard missing commands. Half samples every other tick
with input delay two, Burst drops 20% in groups of four with two ticks
each of input delay, view delay and jitter, Loss drops 20% independently
with fixed two-tick input and view delays, and Uneven uses three ticks
of input delay and one tick each of view delay and jitter with 8% loss
in pairs. Tests check exact trajectory parity with the existing league
and stress runners in recording mode.

## Reproduce

Run from `rikhil/` with the primary simulator dependencies, Node and
Python with NumPy and CPU PyTorch. The [screen script](screen.js) uses
the preserved Wild policies, so it can run without the original scratch
summary. Its `extract` function rebuilds that snapshot from the original
summary when available. New outputs are local to `runs/s7/`.

```sh
export S4_MAX_WORKERS=3
cfg=runs/s7/glint-pilot-in.json
fit=runs/s7/glint-fit.json
short=standard,open,lag,arrival,burst,half
modes=standard,open,lag,arrival,burst,half,loss,uneven
node season7/glint/screen.js glint-screen 1380000000 1
node season7/glint/screen.js glint-ranger 1380100000 8 Ranger
node season7/glint/config.js glint-pilot-in 1380500000 512 1250
node season7/glint/shard.js glint-pilot "$cfg" 0 512
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 python3 -B season7/glint/learn.py \
  glint-fit "$cfg" runs/s7/glint-pilot.json --threads 2
node season7/glint/diagnose.js glint-training "$fit" runs/s7/glint-pilot.json
node season7/glint/diagnose-source.js "$cfg"
node season7/glint/evaluate.js glint-dev "$cfg" "$fit" 1381000000 5 1250 "$short" Ranger \
  Glint,Charge,Guard,Skate,Aim,Dash,Beat,Shield,Relay,Pilot
node season7/glint/evaluate.js glint-near "$cfg" "$fit" 1382000000 5 1500 "$short" \
  Assassin,Stalker,Sniper,Predator,Hunter Relay,Aim,Pilot
node season7/glint/evaluate.js glint-confirm "$cfg" "$fit" 1383000000 4 1500 "$modes" \
  Sprint,Distant,Durable,Orbiting Relay,Glint,Aim,Bound,Bearing,Pilot
node season7/glint/challenge.js glint-known "$cfg" "$fit" 1384000000 12
node season7/glint/repeat.js "$cfg" "$fit"
node season7/glint/evaluate.js report season7/glint/confirmation.json Aim
node season7/glint/evaluate.js report season7/glint/known.json Aim
node --test test/glint.test.js
```

The [separate large recipe](scale.sh) collects 8,192 games in eight
shards and evaluates 1,536 games against the Wild Ranger, 3,072 against
its held variants and 1,080 against near lookalikes. It uses independent
training and evaluation seed blocks. For example, on a dedicated host
with suitable CPU capacity run the following.

```sh
S4_MAX_WORKERS=14 PYTHON=python3 bash season7/glint/scale.sh
```
