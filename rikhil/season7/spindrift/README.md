# Spindrift

This offline study asks whether a durable Spread Shot mirror can exploit Vortex on irregular camera feeds, then whether Vortex can recover using only visible motion. It fixes the equipped stats for each duel and uses the local simulator with 1,500-tick matches. Each start runs both seats. A win scores one and a draw half.

## Counter search

The [scout](scout.json) compared 16 pilots on 40 matched games apiece across short, jitter, burst, loss and uneven. These modes vary action delay, view delay, delivery jitter, dropped frames and burst loss. The original idea was to vary the opening firing tick and therefore the relative phase of the two fans. Delaying by one tick gave 14 wins, 17 draws and nine losses. Longer delays did not consistently help. Atlas, an alternative class, scored 0/26/14. The speed-one mirror Crawler stood out at 20/18/2 against Vortex. The self control scored 10/20/10.

The [confirmation](confirm.json) used 80 new games per pilot. All speed changes preserve maximum reload, penetration and damage. Unused points go to durability. Vortex's nested and equipped builds are changed together for the attacker. The original Vortex controller is the common rival. These are actual counterfactual rollouts from spawn.

| Attacker | W/D/L | Score |
| --- | --- | ---: |
| Self | 27/26/27 | 50.00% |
| Tortoise, speed zero | 35/41/4 | 69.38% |
| Crawler, speed one | 29/41/10 | 61.88% |
| Speed two | 28/36/16 | 57.50% |
| Crawler plus lateral steering | 26/47/7 | 61.88% |
| Crawler plus one tick of opening delay | 38/35/7 | 69.38% |

## Camera-only response

The response leaves Vortex at speed five. Knot estimates the rival's speed level from short visible tracks with launch carry. A visible fan, three consistent votes and an estimated level at most 2.35 enable the slow mirror detector. Activation also requires both an observed interval other than one tick and an interval other than two. Once activated it latches for that duel. The controller never receives an opponent name, seat, delivery profile or world state.

The selected Dodge policy estimates cruise speed from those votes and links visible circles across gaps of up to seven ticks. It predicts nine movement choices, modeling drag and the previous command during the next five ticks. It scores projected crossings out to 34 ticks, penalizes wall pressure and prefers a range near 530 camera pixels with a reversing lateral component. The original Vortex pilot remains warm and supplies the aim. The assumed-fast ablation keeps the gate and steering law while replacing the speed level used in tracking and prediction with seven.

The first [defense screen](defense.json) compared nine options against Crawler, Tortoise and the lateral speed-one variant. Dodge scored 3/45/12 versus Vortex 5/32/23. The next [refinement](refine.json) compared eight options on new starts. The release-aware aim variants lost ground. The [frozen choice](choice.json) was Dodge at 7/67/16 against 9/49/32. Selection used average score plus a small terminal-health term on draws, 0.03 times the health difference divided by 300. Health is used only for training adjudication. All reported scores omit that term.

## Validation design

The fixed panel changes starts. The fresh panel changes starts and all six rival configurations, including two modified Vortex pilots and four variants based on Rapid5 and Dual5. The latter share ancestry with Vortex. Two other panels test eight control pilots on irregular feeds and four slow opponents on regular one- or two-tick feeds. All intervals resample starts within each mode and rival, keeping seats together for 4,000 replicates. The paired delta in each report compares with unmodified Vortex. The intervals describe start uncertainty for this fixed set of pilots.

## Reproduction

Run from rikhil. The study stages below regenerate their named JSON records in place. Tests use the archived study packets and pilots. The audit verifies schedules, paired scores, unchanged results when no action changes and representative full matches. Use `--full` on audit.js to replay every result. The separate timing stage replays camera histories through both actors.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test season7/spindrift/spindrift.test.js
for stage in scout confirm defense refine validation audit timing; do
  node --single-threaded-gc --v8-pool-size=1 "season7/spindrift/$stage.js" || exit 1
done
```

To use the fixed response call `create({response:true,evade:{}},side)` from index.js on Vortex's original build. To run Tortoise call `create({speed:0},side)` with the build from `actor({speed:0}).build`. Each packet contains the exact player and opponent arguments. The schedule loops over conditions, rivals, starts and seats in that order. Each row gives outcome, duration, both terminal health values, activation tick and count of changed delivered commands. A negative activation tick means the intervention did not activate. Attackers with an opening delay or tactic log the start of that wrapper instead.

## Results

The speed-zero Tortoise equips `[0,7,7,7,0,7,5,0]`. It scored 69.38% [63.75%, 75.00%] on confirmation. The delayed Crawler equips `[0,7,7,7,1,6,5,0]` and uses `{speed:1,delay:1}`. Both exploit a specific irregular-feed matchup. Neither has been established as a general replacement for Vortex.

The response mitigates the loss rate by trading some wins for draws. It remains below a half-point average against slow mirrors. Its fixed Spread Shot stats are `[0,7,7,7,5,4,3,0]`.

| Panel | Vortex W/D/L | Spindrift W/D/L | Score change in percentage points |
| --- | --- | --- | --- |
| [Original three counters](fixed-report.json) | 12/112/56 | 4/140/36 | +3.33 [−1.11, +7.50] |
| [Six fresh variants](fresh-report.json) | 38/183/139 | 25/242/93 | +4.58 [+0.97, +8.19] |
| [Other pilots](controls-report.json) | 77/44/39 | 77/44/39 | 0 |
| [Regular delivery](cadence-report.json) | 50/41/5 | 50/41/5 | 0 |

On the six new variants the score rose from 35.97% to 40.56%. The assumed-fast ablation scored 33/188/139, giving Spindrift a paired advantage of 5.28 points [1.81, 8.89]. Gains were concentrated in burst and uneven modes at +13.19 and +10.42 points. Short and loss were slightly worse. First and second seat changes were +1.39 and +7.78 points. The gate intervened in all 360 fresh games and in none of the 256 controls. Unchanged controls provide limited evidence of specificity.

The [audit](audit.json) covers 4,332 games, 5,189,456 ticks and 3,544.963 summed worker seconds. It reproduced 96 examples exactly. The [timing run](timing.json) checked 60 original Vortex trajectories and replayed 46,144 identical delivered frames. The median of five measured passes after two warmups was 392.28 microseconds per frame for Spindrift and 358.89 for Vortex, a 9.3% increase. These are controller call times under local load. Inference timing excludes simulation. The game counts exclude verification and timing replays.

The original Vortex digest is `0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2`. To verify an exact row run the command below. The [fresh packet](fresh.json) digest is `c30e55cea770441229904098bda0205c743316e0b534eee706b7b99231412200`. Its rows.Spindrift[0] uses seed 2145050000, first seat, short mode, rival Drift. It drew after 1,500 ticks with 198 and 238 health, activating at tick 12 and changing 289 commands.

```sh
node --single-threaded-gc --v8-pool-size=1 season7/spindrift/audit.js one fresh Spindrift 0
```
