# Azimuth on full-rate Spread Shot mirrors

## Findings

**The pressure controller turned more draws into wins, at a real cost in losses.** The fitted response model did not establish an advantage over Linear. Prefer testing Linear first when optimizing for score. Guard lost far less often on these panels.

| Arm | Repeat W/D/L | Score | General W/D/L | Score | Median CPU µs/frame |
|---|---|---:|---|---:|---:|
| Guard | 17/365/2 | 51.95% | 8/280/0 | 51.39% | 163.3 |
| Raw | 45/280/59 | 48.18% | 48/194/46 | 50.35% | 125.6 |
| Still | 91/244/49 | 55.47% | 89/165/34 | 59.55% | 176.1 |
| Linear | 98/242/44 | 57.03% | 105/150/33 | 62.50% | 163.8 |
| Azimuth | 100/238/46 | 57.03% | 97/150/41 | 59.72% | 172.8 |
| Four | 109/220/55 | 57.03% | 98/152/38 | 60.42% | 179.4 |

Azimuth improved on Guard by 5.08 percentage points on Repeat (95% interval +2.08 to +8.20) and 8.33 on General (+4.69 to +11.81). Of Guard's 365 Repeat draws, Azimuth won 88 and lost 41. Across the 96 Repeat games per rival, Azimuth recorded 14/78/4 against Strand, 49/21/26 against Haven2, 20/62/14 against Vortex and 17/77/2 against Guard. Haven2 accounted for more than half the losses.

Against Raw, the same-build control, Azimuth gained 8.85 points on Repeat and 9.38 on General. Relative to Linear, the changes were zero (−3.91 to +3.91) and −2.78 (−6.60 to +0.87). Linear was selected for further study after seeing these results. Each method was [timed](cost.json) on six replays of its own eight camera streams following a warm-up. Stream lengths and observations therefore vary. The fitted displacement predictor had greater squared error than the half-velocity estimate on Azimuth's 4,355 timing labels (704 versus 583 in normalized units).

The local study retained **6,336 simulated games and 8,558,587 ticks**. The four tests passed, including both-seat replay, delayed labels, record integrity and deployment checks.

## Method

The player uses [Vortex](../../../models/vortex.json) with a legal Spread Shot reallocation to [0,7,7,7,7,2,1,2]. The last four entries give projectile speed, body damage, maximum health and regeneration. The **Raw** arm stops there. The **Guard** baseline uses Pulsar Guard over Strand on its own speed-two build.

The movement arms keep Raw's aim and firing decisions. On each observed frame they use public fan signatures to identify a Spread Shot and estimate its projectile speed. After 160 ticks, while the target is visible and the player has at least 55% health with no damage for 30 ticks, [motion.js](motion.js) scores eight movement directions and coasting. A short simulation of visible hostile and friendly projectiles estimates how much incoming fire can pass through friendly cover. The score combines that risk with pressure toward a 255-pixel gap, staying clear of walls, the pilot's proposed direction and a lateral term. A nonunit delivery step permanently turns off the correction. No opponent name, opponent health, seed, simulator object, seat or outcome enters the pilot.

* **Still** sets the lateral term to zero. **Linear** uses twice the rival's smoothed lateral velocity divided by five.
* **Azimuth** uses four times a prediction of the rival's next 30 ticks of lateral displacement divided by 150, clipped to ±1 before scaling. **Four** uses the same controller with [0,7,7,7,7,1,0,4].
* [response.js](response.js) implements recursive ridge regression with a 0.996 forgetting factor. Each pilot starts fresh. Predictions use motion, relative orientation, wall proximity and the pilot's movement. A target matures only when that exact future camera tick is observed with a visible body. Positions are projected onto the normal saved at prediction time. The arms with a zero prediction coefficient still run the fit, equalizing computation in the ablation.

## Selection

We first compared Strand, Guard and Lumen on 64 games each. Guard won four with zero losses. The subsequent screens reused the first 32 cases. Six fan aim variants in [scout.js](scout.js) won no games and the six Guard movement variants in [move.js](move.js) won at most two apiece. Reallocating stats changed the picture. The fastest build with predicted lateral movement in [gear.js](gear.js) won nine and lost two. Regeneration two in [fast.js](fast.js) won eleven and lost four. On 128 further development games per arm in [refine.js](refine.js), regeneration two won 44 and lost 16 versus Guard's two wins and zero losses. [spring.js](spring.js) tried other allocations and lateral controls on the first 64 of these cases. We carried regeneration four forward as a secondary variant. Development outcomes informed selection and stay separate from the paired retest.

## Design and reproduction

The locked [repeat and general schedules](fields.js) use 12 and six starts per opponent and setting respectively. Both seats play every start. All six arms have identical starts within a panel, across center, open, arena and clean with one camera frame per tick. General uses six alternative pilots, including a Lumen arm seen as a player in the opening screen. They share controller ancestry with the development roster. Neither panel measures performance against human players.

A win scores one, a 1,500-tick draw half, and a loss zero. The [report](report.json) includes paired 95% bootstrap intervals over 4,000 resamples of whole starts with both seats, within each fixed opponent and setting. Intervals describe these panels, without multiplicity adjustment. Conversion grids have reference outcomes in rows and candidate outcomes in columns, both in win, draw, loss order. The [ledger](ledger.json) counts simulations from selection and retest, including deliberate reuse of starts across arms. It excludes timing and test replays.

From rikhil/ run `sh season7/meridian/azimuth/local.sh` for single-worker reproduction, overwriting local records. Run `node season7/meridian/azimuth/report.js` to rebuild summaries from existing records. Use `playable(id,read)` from playable.js with Azimuth, AzimuthLinear, AzimuthStill, AzimuthRaw or AzimuthFour. Raw is a standard pilot. For the other records call `createAzimuth(record,side,createAgent)` for each game. The [optional Polar panels](scale.js) need runtime registration and are excluded from this study.
