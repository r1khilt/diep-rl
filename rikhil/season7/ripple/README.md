# Ripple

[Helm](helm.json) wraps the frozen Summit Spread Shot build. It estimates
how much of each fan will get through and chooses a path for the next
opening. This is an experimental response to long Spread Shot duels.
The control policy continues running on every camera frame.

## What the controller sees

Ripple uses only the delivered camera and public arena side. It sees
rounded positions, colors, sizes, own health and elapsed camera ticks.
It receives no opponent health, build, nickname, seed, mode or private
physics state. It waits at least 70 ticks by default and requires recent
evidence of the opposing center shot and a diverging wing pair.
Unconfirmed frames and detected lag keep Summit's command. A test checks
one opening against each of the other 47 legal classes. This does not
rule out all possible visual ambiguities.

[The projection](lanes.js) matches pellets of like color and radius in
world coordinates, allowing at most one new match per previous pellet.
It extrapolates measured velocity with drag toward a nominal cruise speed
for 18 ticks. The projection uses a closed-form distance at each camera
tick. It never runs a simulated game or predicts an opponent command.

- An undamaged center has capacity 1, and a wing has 0.6. Capacity is
  nominal health times relative impact strength. Under the reference
  build, a center contact can spend 7 of 12.5 health per tick. Each
  overlap spends up to 0.56 times both strength factors, bounded by
  either pellet's remaining capacity. The forecast charges all overlaps
  in time order. Only the present contact carries into the next frame.
- A shot can survive a collision. The movement calculation reserves some
  danger even for a predicted cancellation. It estimates each pellet's
  closest approach on nine possible headings and compares incoming risk
  with outgoing pressure near the opponent. An advantage with at least
  seven clear ticks can trigger a short push. Incoming danger, recent
  damage and low own health restrict the trigger.
- On a nominal firing tick, the controller checks the forward pellet of
  the active pair against the remaining enemy screen. It keeps Summit's
  aim when the path looks clear. Otherwise it scores offsets of 18, 35
  and 52 camera pixels on either side, penalizing large deviations.
- Blind retains Helm's movement parameters but sets contact spending to
  zero. All incoming shots count at full strength and no projected
  collision can divert aim. This jointly ablates two uses of the
  estimate. Straight disables only the aim correction.

The forecast ignores unobserved future shots, changes of course,
deflection, hidden prior damage and exact shot variation. Contact order
within a tick follows camera order. Nominal launch timing and capacity
can both be wrong against unusual builds or altered physics.

## Selection

All records below count wins, losses and draws in that order. Every
comparison plays both seats at 1,500 ticks per game. The initial control
run used Kestrel, local Duelist, Cover and Pulse as opponents in standard
and arena conditions. Kestrel and Summit both went 6–5–37 on exactly the
same outcomes and durations. Local Duelist went 14–12–22. The subsequent
screens therefore used Kestrel as the shared reference for the unchanged
Spread Shot pilot.

| Candidate | Standard screen | Arena screen | Both |
| --- | ---: | ---: | ---: |
| Kestrel | 2–4–10 | 1–0–15 | 3–4–25 |
| Local Duelist | 5–7–4 | 5–4–7 | 10–11–11 |
| Bore | 8–5–3 | 7–5–4 | 15–10–7 |
| Helm | 7–4–5 | 9–2–5 | 16–6–10 |

The screens used two starts per rival in each mode. Only policies common
to both are tabulated. The first screen tested seven variants. The
second retained Bore and Helm and added seven variants with low-health
retreat or pressure-sensitive spacing. Helm was selected for independent
comparison. The first screen preceded a fix to cap repeated contact costs
for the same virtual aim candidate. The confirmation uses the fixed code.

## Independent comparison

On 36 fresh starts with both seats, Helm scored **65.97%**. Its 25
extra wins relative to Kestrel cost one extra loss overall. The
[paired outcomes](confirmation.json) cover all 288 games at 1,500 ticks
maximum. Each opponent had three starts per mode. The panel mixes closely
related Spread Shot controllers, including Duelist and two of its
variants. These results apply to this simulator and opponent mix.

| Opponent | Kestrel | Local Duelist | Blind | Helm |
| --- | ---: | ---: | ---: | ---: |
| Kestrel | 1–1–10 | 2–4–6 | 1–0–11 | 5–3–4 |
| Local Duelist | 4–2–6 | 5–5–2 | 2–2–8 | 7–0–5 |
| Cover | 0–2–10 | 1–5–6 | 0–3–9 | 5–5–2 |
| Pulse | 1–1–10 | 3–3–6 | 1–0–11 | 7–1–4 |
| Shadow | 0–0–12 | 2–2–8 | 3–1–8 | 3–0–9 |
| Surge | 3–4–5 | 4–5–3 | 2–5–5 | 7–2–3 |
| All | 9–10–53 | 17–24–31 | 9–11–52 | **34–11–27** |
| Score | 49.31% | 45.14% | 48.61% | **65.97%** |

Paired 95% intervals use 4,000 bootstrap draws of starts within each
mode, keeping the seats together. With half credit for draws, Helm
gained 16.67 percentage points over Kestrel [6.94, 25.69] and 20.83
over Duelist [9.72, 31.94]. Against Blind the gain was 17.36 points
[7.64, 26.39], with equal total losses. This comparison supports using
estimated contact in the policy. It does not establish the accuracy of
any individual prediction.

Of Kestrel's 53 draws, Helm converted 27 into wins and eight into
losses. One former win became a loss, while eight former losses became
wins or draws. The loss rate changed by +1.39 points [−9.72, 12.50]
versus Kestrel and −18.06 [−31.94, −5.56] versus Duelist. Cover caused
five of Helm's eleven losses. More starts are needed to estimate the
downside precisely.

## Reproduction

Run from `rikhil/`. The first three commands are development runs. The
fourth uses disjoint starts and an expanded opponent list. The report
checks seed, seat, enemy and condition ordering as it compresses the raw
games. A value of 1 means a win, 0 a draw and −1 a loss.

```sh
S4_MAX_WORKERS=2 node season7/ripple/evaluate.js ripple-controls 900010000 3 Kestrel,Summit,Duelist Kestrel,Duelist,Cover,Pulse standard,arena
S4_MAX_WORKERS=2 node season7/ripple/evaluate.js ripple-pilot 900020000 2 Kestrel,Duelist,Ripple,Splice,Bore,Veil,Glass,Hook,Helm Kestrel,Duelist,Cover,Pulse
S4_MAX_WORKERS=2 node season7/ripple/evaluate.js ripple-pressure 900030000 2 Kestrel,Duelist,Helm,Bore,Tide,Break,Swell,Float,Warp,Curl,Slip Kestrel,Duelist,Cover,Pulse arena
S4_MAX_WORKERS=2 node season7/ripple/evaluate.js ripple-confirm 900100000 3 Kestrel,Duelist,Helm,Blind Kestrel,Duelist,Cover,Pulse,Shadow,Surge standard,arena
node season7/ripple/report.js ripple-confirm
S4_MAX_WORKERS=2 node --test test/ripple.test.js
```

## Search

[Config](config.js) writes a self-contained JSON recipe with Summit,
the starting parameters, controls and opponent roster. [Training](train.js)
mutates and crosses the parameters above the frozen pilot. Every proposal
plays both seats on a common schedule. The shortlist plays another
disjoint schedule before the next generation. Fitness uses terminal wins
minus weighted losses per game. The balanced, safe and attack settings
weight losses by 1, 1.85 and 0.8 respectively. If scores tie, more wins
break the tie. The evaluation set uses half a point for each draw and
contains three rivals omitted from search, Shadow, Echo and Breach.

| Preset | Population | Generations | Maximum games including evaluation |
| --- | ---: | ---: | ---: |
| smoke | 4 | 1 | 68 |
| pilot | 12 | 4 | 616 |
| full | 36 | 48 | 52,704 |
| large | 64 | 72 | 234,432 |

The smoke run uses short games for wiring checks. Its outcomes have no
selection value. The other presets have soft time limits checked between
generations. Their counts are capacity limits. Actual completed games,
ticks and worker time appear under `usage` in each run. The generator
reserves a block of 100,000 seeds for each shard. The second half is
reserved for evaluation. Choose distinct blocks for independent runs.

```sh
node season7/ripple/config.js ripple-smoke 901000000 smoke safe
S4_MAX_WORKERS=2 node season7/ripple/train.js ripple-smoke
node season7/ripple/config.js ripple-balanced 901100000 full balanced
node season7/ripple/config.js ripple-safe 901200000 full safe
node season7/ripple/config.js ripple-attack 901300000 full attack
```

For a dedicated training machine, include the chosen recipe with entry
`ripple/train` and run `node season7/ripple/train.js ripple-balanced`
with the worker count configured for that host. For a separate local
comparison, pass `Trained` in the list of candidates and the output JSON
as the final evaluator argument. The evaluator rejects overlaps with
the stored training and evaluation ranges.

## Open layouts and changed physics

We then froze the same Helm for a [separate panel](transfer.json). It
included Kestrel, Duelist, Cover, Echo, Breach and Sparrow. Each opponent
played three fresh starts from both seats in open and physics modes.
Helm went 43–8–21, Kestrel 17–6–49 and Duelist 32–16–24. The gain over
Kestrel was 16.67 points [6.94, 26.39]. Seven of Kestrel's draws
became losses and 25 became wins. Across both confirmation panels Helm
went 77–19–48 for 70.14%, Kestrel 26–16–102 for 53.47% and Duelist
49–40–55 for 53.13%. Those panels use different opponents.

```sh
S4_MAX_WORKERS=2 node season7/ripple/evaluate.js ripple-transfer 900150000 3 Kestrel,Duelist,Helm Kestrel,Duelist,Cover,Echo,Breach,Sparrow open,physics
node season7/ripple/report.js ripple-transfer
npm run duel -- 900150000 Kestrel open 0 60 Helm
```
