# Equinox7

## Fresh results

**Equinox7 gained on AzimuthLinear outside the mirror matchup.** Its score stayed within one percentage point of accelerated HeliosPress on the three main panels. The paired intervals against Press include zero. Linear remains stronger on the full-rate mirror panel.

| Panel | Linear W/D/L | Press W/D/L | Lean W/D/L | Aim W/D/L | Equinox7 W/D/L | Equinox7 score |
|---|---|---|---|---|---|---:|
| Repeat | 416/7/57 | 431/23/26 | 424/11/45 | 424/11/45 | 434/9/37 | 91.35% |
| Transfer | 353/19/44 | 377/19/20 | 379/16/21 | 379/16/21 | 384/10/22 | 93.51% |
| Delay | 261/21/30 | 281/19/12 | 268/16/28 | 282/9/21 | 286/4/22 | 92.31% |
| Other | 146/4/6 | 146/3/7 | 152/1/3 | 152/1/3 | 151/0/5 | 96.79% |
| Mirror | 114/18/4 | 86/50/0 | 104/20/12 | 104/20/12 | 104/20/12 | 83.82% |
| Half | 56/4/8 | 51/11/6 | 52/2/14 | 52/2/14 | 52/2/14 | 77.94% |

| Paired score change in percentage points (95% interval) | Against Linear | Against Press | Against Aim |
|---|---|---|---|
| Repeat | +3.96 [1.04, 6.88] | −0.83 [−3.33, 1.56] | +1.88 [−0.31, 4.06] |
| Transfer | +6.37 [3.97, 8.89] | +0.60 [−0.96, 2.16] | +0.48 [−1.20, 2.16] |
| Delay | +5.29 [2.72, 7.85] | −0.80 [−3.53, 1.92] | +0.48 [−1.28, 2.24] |
| Mirror | −6.62 [−10.29, −2.94] | +2.21 [−1.47, 5.88] | 0 [0, 0] |

The build change accounts for much of the Transfer gain. On Delay, Aim improved on Lean by 3.37 points [2.08, 4.65]. The additional movement layer has an uncertain net benefit. On Transfer it raised Overlord scores from 95.54% to 99.11% and Annihilator from 90.62% to 93.75%, but Factory fell from 82.81% to 81.25%, Gunner Trapper from 89.06% to 81.25% and Auto Gunner from 96.88% to 93.75%. Gunner stayed at 96.88%. These class splits are descriptive. The new movement layer needs more work against minions and traps.

The local records cover 16,956 games and 7,317,956 ticks, including 7,840 fresh comparison games. Median CPU microseconds per delivered frame were 36.6 for Linear, 53.1 for Press, 36.5 for Lean, 51.7 for Aim and 56.6 for Equinox7. Four local tests passed, covering runtime construction, schedule integrity, tracker signatures and both-seat Factory replay.

## Policy and controls

This is a speed-seven Spread Shot generalist for the offline duel simulator. Every pilot chooses a legal build before seeing a camera frame. The four target families are Factory, Overlord, Annihilator and rapid guns. The [runtime](playable.js) consumes the same rounded camera as the underlying pilot. No opponent identifier, health label for the rival, seed, schedule or simulator state enters the policy.

* **Linear** is unmodified AzimuthLinear. **Press** is the accelerated HeliosPress build with its shared forecast service.
* **Lean** moves Linear's two regeneration points into movement and health for a [1,7,7,7,7,2,2,0] build. It keeps the underlying pilot and Linear movement correction.
* **Aim** adds [timing corrections](timing.js) from Aster, Vega and Lyra using the Kepler weights and projectile speed seven. The two-tick branch uses VegaWide settings. The Blend aiming rule requires delivery gaps, with camera evidence ruling out mirrors and Factory.
* **Equinox7** adds local movement planning. [Tracking](tracker.js) associates red silhouettes across camera frames. Once the hostile fan is recognized it stops the new movement layer. Large disks, small rapid projectiles and triangular drones select [movement rules](motion.js) that score eight directions and coasting under predicted exposure. A visible square Factory body activates a [separate planner](orbit.js) that projects its minions under continued motion and pursuit. The costs favor paths passing clear of the pack while retaining the pilot's aim. The projection uses an approximate movement scale. It can misclassify fading projectiles or other classes with similar silhouettes.

The underlying Linear mirror movement still switches off after a nonunit delivery step. Generalist movement and the aiming layers continue to operate. The alternate-frame mirror tests below therefore matter separately.

## Design

Early screens used eight historical classes and four training opponents from Zenith's league. They explored eight steering rules, seven changes in point allocation, Factory pursuit, minion targeting, delayed aim, large-projectile evasion and drone and gun movement. The twelve diagnostic games in trace.json recorded public silhouettes to help distinguish drones from traps. Development data including any reused starts influenced selection. All results below use newly allocated starts after freezing the arms.

The [schedules](panels.js) give every arm the same seed and both seats in each setting. Each game ends at elimination or 1,500 ticks. Wins count one, draws half. **Repeat** uses the twelve development rivals on five fresh starts per condition. **Transfer** uses ten additional league policies and sixteen distinct mutations of historical pilots, with two starts per condition. These share ancestry with the training set. Both use center, open, arena and clean. **Delay** uses the Transfer roster with short, jitter and sampled delivery. **Other** covers the remaining 39 nonmirror classes in center and clean, one start each. **Mirror** uses 17 Spread Shot pilots in center and clean. **Half** uses the same pilots under half and sampled delivery.

[Paired intervals](report.json) use 4,000 bootstrap replicates resampling starts within a fixed opponent and setting, keeping both seats together. Intervals quantify start variation only. They do not adjust for multiple comparisons. Other and Half each have one start per cell and no intervals. Conversion tables index reference outcomes by row and candidate outcomes by column in win, draw, loss order. Each panel has a different mix of opponents and delivery settings. They are reported separately.

## Reproduction

Run `sh season7/meridian/equinox7/local.sh` from rikhil/ for the one-worker recipe. This overwrites local records. The simulation requires the existing Azimuth and accelerated Helios registrations. For summaries alone use `node season7/meridian/equinox7/report.js`. The [ledger](ledger.json) counts retained development and confirmation simulations, excluding timing runs and tests. The [timing runs](cost.json) replay each policy's own delivered frames from twelve games for five measured passes after a warm-up. Input lengths and positions may differ across policies. CPU times exclude simulation and pilot construction.

Call `playable(id,read)` for Equinox7, Equinox7Lean or Equinox7Aim, then `createEquinox7(record,side,createAgent)` once per game. The runtime constructor does not load an opponent roster.
