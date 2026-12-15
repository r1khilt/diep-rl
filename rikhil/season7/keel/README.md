# Keel · Bastion versus fast Factory pilots

**Keep Bastion as the default.** Keel's estimated full-rate advantage
fell from +4.17 to +1.07 percentage points in a larger independent test.
Both intervals include zero. The irregular comparison tied exactly.
The complete experiment recorded 9,656 primary games and 2,070,398 ticks,
including the command checks and excluding diagnostics and repeated tests.

## What changed

[Keel](index.js) wraps the frozen [Bastion](../bastion/local.json). The
legal Spread Shot allocation stays 0/7/7/7/7/3/2/0. Bastion remains active
on a camera sampled regularly every two ticks. Keel starts after the first
frame, only after seeing both a red radius-31 square and a red radius-17
round minion. Seeing a round rival vetoes the response for the rest of the
game. The controller receives the ordinary rounded frame and public arena
side. It has no rival labels, transport settings, seat or seed.

* **Full rate.** The selected move ranks eight directions by their projected
  paths under drag. It penalizes crossings with tracked pellets and minions,
  penalizes losing vertical sight of the square, and keeps a modest lateral
  preference while approaching a target range of 240. It estimates changes
  in direction after the command delay and keeps the inherited cursor.
* **Irregular timing.** Once source frames show inconsistent intervals or a
  gap above two, the new setting pursues the body directly. It projects the
  target and minions from their visible histories and weighs candidate aim
  angles across several plausible firing groups. A Gaussian weight centered
  on five ticks downweights uncertain groups. The score combines both
  barrels' coverage, prioritizes the body and gives the inherited direction
  a small bonus. Until the first irregular gap, the regular branch may act.
* The parent observes every delivered frame. Regular two-tick samples stay on
  Bastion. With a stale square sighting the extrapolation stops after 12
  ticks, and after 45 ticks Keel returns control to the parent.

## Search

The [probe](probe.json) compared 16 policies on common starts. The first
aim-only option scored 30/34/0 and the first move-only option scored
42/22/0 versus Bastion's 42/21/1. The [pursuit screen](charge.json) held aim
fixed. [Irregular screening](gaps.json) varied both pursuit and aim after a
gap. Each of these two screens compared 12 choices including Bastion. Each
screening policy played 64 games at a cap of 900 ticks.

The [qualification plan](protocol.md) ranks each screen by score plus 0.12
times average terminal health-fraction advantage. The three strongest new
settings advanced in each branch. Each finalist played 192 games on new
starts at a cap of 1,100. [Squeeze](full.json) scored 128/64/0 versus
Bastion's 114/78/0. With Squeeze fixed before irregular gaps, [Charge](broken.json)
scored 150/41/1 versus 147/45/0 when reverting to Bastion after gaps. These
panels selected the model, so their estimated gains are optimistic.

## Independent confirmation

The primary simulator paired both seats against Balanced Quay and Early
Pincer. Each condition used 40 previously unseen starts and a 1,500-tick
cap. The two main panels each have 120 independent starts. Counts are
wins / losses / draws. A draw earns half a point. Score changes are Keel
minus Bastion in percentage points. The paired bootstrap samples 4,000
times within condition, retaining both seats and both opponents for every
selected start.

| Connection and opponent | Bastion | Keel | Change [95% interval] |
| --- | ---: | ---: | ---: |
| Full rate, all | 310/168/2 | 330/148/2 | +4.17 [−0.52, +8.85] |
| Center | 112/46/2 | 116/44/0 | +1.88 [−6.25, +10.63] |
| Open | 91/69/0 | 96/62/2 | +3.75 [−3.44, +10.94] |
| Arena | 107/53/0 | 118/42/0 | +6.88 [−1.25, +15.63] |
| Full rate, Quay | 148/92/0 | 159/81/0 | +4.58 [−2.50, +11.67] |
| Full rate, Pincer | 162/76/2 | 171/67/2 | +3.75 [−1.67, +8.96] |
| Irregular, all | 387/93/0 | 386/92/2 | 0.00 [−2.81, +2.92] |
| Open lag | 78/82/0 | 84/75/1 | +4.06 [−3.44, +11.56] |
| Center jitter | 158/2/0 | 155/5/0 | −1.88 [−4.38, +0.63] |
| Center burst | 151/9/0 | 147/12/1 | −2.19 [−6.25, +1.88] |
| Irregular, Quay | 195/45/0 | 197/43/0 | +0.83 [−2.92, +4.58] |
| Irregular, Pincer | 192/48/0 | 189/49/2 | −0.83 [−4.58, +3.13] |

The adjusted 97.5% intervals are [−1.15, +9.48] at full rate and
[−3.23, +3.23] with irregular arrivals. Neither main comparison cleared
the predeclared threshold. At full rate Keel improved 73 individual outcomes,
worsened 53 and tied 354. Mean duration increased from 7.36 to 8.21 seconds.
On irregular connections Keel improved 26 outcomes, worsened 25 and tied
429. The two draws leave the points level.

Open lag adds one tick each way with one tick of jitter. Center jitter uses
two ticks in both directions with two ticks of jitter. Center burst uses
two input ticks, one view tick, one tick of jitter and a 12% target loss
rate in bursts of three. The two main comparisons use 97.5% intervals for
a family-wise 5% error rate. Opponent and condition breakdowns are exploratory.
These estimates concern the primary simulator only.

## Full-rate follow-up

[Replaying the locked policy](repeat.json) on 128 additional starts per
full-rate condition yielded **958/575/3 for Bastion and 974/558/4 for
Keel** (62.47% and 63.54%). The paired difference was +1.07 points
[−1.60, +3.71]. Changes were +0.98 [−2.73, +4.62] against Quay and
+1.17 [−2.54, +4.88] against Pincer. Mean duration increased from 7.57
to 8.55 seconds. Keel improved 218 results and worsened 203. The other
1,115 tied. This exploratory follow-up used 384 independent starts and
3,072 new games. Its original motivation was the positive but uncertain
full-rate estimate. The results above exclude the initial panel.

## Command checks

The [command audit](controls.json) ran a reference and wrapped pilot
on identical frames. It compared every action field while only the reference
pilot drove the simulator. The second parent adds frozen Lens and Squint
networks underneath Bastion, matching the tested Polar configuration.

| Reference pilot | Non-Factory changes | Regular two-tick Factory changes | Other Factory changes |
| --- | ---: | ---: | ---: |
| Bastion | 0 / 30,399 | 0 / 4,853 | 5,318 / 11,133 |
| Bastion with Lens and Squint | 0 / 31,239 | 0 / 4,853 | 5,318 / 11,133 |

The negative controls faced Aurora, Sail, Maple, Necromancer, Penta Shot,
Auto Trapper, Annihilator and Rocketeer on 128 games per parent. The
regular two-tick check used both zero and two ticks of added input delay
on 48 games per parent against Quay, Pincer and Scaled Formation. The
other Factory controls changed commands in all 72 games per parent. A
further 72 games let Keel drive and compared the two wrapped parents.
Every one of the 11,519 commands matched. These finite checks cannot
guarantee identical behavior on an arbitrary new stream.

## Reproduction

From the project directory under `rikhil/`, verify all stored results and
rerun representative games. The [selected parameters](params.json) are
the `keel` field of the [complete model](local.json). Dispatch this field
first by running `createKeel(weights,side,createAgent(base,side))` where
`base` omits only the Keel field. The evaluation harness explicitly wraps
the parent so the experiment works without a shared registry change.

```sh
node --test test/keel.test.js
node season7/keel/replay.js
```

To reproduce from the initial screen, run the following in order. The
primary-only runner uses at most three workers. Selection reads earlier
stages from this same directory. Each ledger stores outcomes ordered by
condition, opponent, start, then seat 0 and 1. The four fields are signed
result, ticks, timeout flag and terminal normalized health advantage in
thousandths. Command checks store ticks, calls and changed commands.

```sh
node season7/keel/probe.js > season7/keel/probe.json
node season7/keel/charge.js > season7/keel/charge.json
node season7/keel/gaps.js > season7/keel/gaps.json
node season7/keel/select.js full > season7/keel/full.json
node season7/keel/select.js broken > season7/keel/broken.json
node season7/keel/select.js model > season7/keel/params.json
node season7/keel/confirm.js model > season7/keel/local.json
node season7/keel/confirm.js > season7/keel/confirm.json
node season7/keel/controls.js > season7/keel/controls.json
node season7/keel/repeat.js > season7/keel/repeat.json
```
