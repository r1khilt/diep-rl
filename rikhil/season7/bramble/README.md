# Bramble

Bramble wraps Equinox, leaving its original build and policies in place. A small preliminary screen found that most losses to Tri-Trapper and Mega Trapper occurred during uneven frame delivery and bursts of missing observations. The intervention requires two observed gaps, an irregular frame history and recent body contact. With a regular one- or two-tick stride it returns Equinox's action unchanged.

Tri-Trapper emits several radius-12 triangles at roughly equal distances from the body and widely separated angles. The initial detector looked for two such rays. The stricter setting requires three distinct rays at pairwise angular separations consistent with three barrels. Mega Trapper emits a radius-24 triangle close to the body. A small opposing round vetoes detection, and a nearby radius-15 triangle disqualifies a Mega release. These are rounded Spread Shot camera measurements. No opponent class label, simulator state, seed, transport label or clock is passed to the wrapper.

## Learned corrections

The policy follows visible trap motion in world coordinates after adding the camera offset. It predicts overlap with nine possible movements at five horizons. Nearby screens increase the value of lateral movement. The pilot commits to one passing side until wall pressure or enemy motion favors switching. Its lead calculation uses Drift's estimate of command timing to select the staggered barrel group. An optional aim search scores five offsets through the visible screen.

Separate cross-entropy searches evolve 12 parameters per opponent. Each of eight generations contains the unchanged control and nine challengers playing five shared layouts in both seats. The initial population includes four hand-specified approaches. Later generations retain one elite and sample a diagonal Gaussian around the top three, with a minimum exploration width of 10% of each parameter range. The objective combines terminal result with 0.2 times remaining health difference divided by 180 and a small speed adjustment. Training uses an 850-tick limit.

Training and selection use the public Wild first-wave policy and an aggressive Chase variant. Selection compares the control, mean of the generation winners, last three winners, movement-only mean and mean without the opening search on 24 fresh starts per class with both seats. Win-minus-loss balance ranks challengers and shaped return breaks ties. Both selected heads disabled the opening search. Tri-Trapper selection was 48 wins against 32 for Equinox. Mega Trapper selection was 48 against 31. These saturated results leave little evidence about the benefit of aim adjustment compared with movement alone.

## Reproduction

Run from rikhil. Each command uses one simulation loop. No network or accelerator is needed.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/bramble/games.js
for id in Tri Mega; do
  node season7/bramble/train.js train "$id" 0 8 10 5
  node season7/bramble/train.js select "$id" 0 24
done
node --test test/bramble.test.js
node season7/bramble/check.js audit 0
node season7/bramble/check.js run 0 8
node season7/bramble/check.js report 0
node season7/bramble/check.js audit 0 strict
node season7/bramble/check.js run 0 8 strict
node season7/bramble/check.js report 0 strict
node season7/bramble/check.js audit 0 release
node season7/bramble/check.js run 0 8 release
node season7/bramble/check.js report 0 release
```

The verification schedule uses 1,500 ticks, eight start seeds per cell and both seats. Each class faces its original policy and three alternatives excluded from training and selection. Strafe changes orbit, spacing, lead and shelter. Fast uses a Wild opening. Mutant applies an independently seeded Wild mutation. These are new policies within one controller family. The eight test modes include center, open, physics, short, sampled, burst, uneven and half. The compact matched rows follow schedule(0, 8) for the initial gate and schedule(1, 8) for the strict gate and contain control result, Bramble result, control ticks, Bramble ticks and number of changed commands. The 95% intervals resample layouts inside each fixed opponent and mode, keeping paired seats together.

## Detector revision

The [two-ray run](exploratory.json) gained 9.91 percentage points [8.74, 11.13] over Equinox on 1,024 matched games. However, two of 246 unrelated-class games triggered intervention. Ordinary Trapper on burst seed 1559800073 and Overtrapper on uneven seed 1559800080 each produced two apparent launch angles. The original detector is retained solely for reproducibility.

The strict check keeps the selected coefficients frozen. It uses new start seeds for both target classes. The three alternate enemy policies per class remained outside fitting and selection but also appeared in the initial validation. The off-target audit repeats the 246-game panel across all other 41 classes, then adds 192 new games against ordinary Trapper, Gunner Trapper, Overtrapper and Auto Trapper.

The [three-ray run](strict.json) gained 10.11 percentage points [8.89, 11.33] but activated against ordinary Trapper on one new burst seed, 1559805010. A triangular arrangement can occur among older traps. The final release gate also checks that the visible triangles sit on the expected muzzle ring (36–48 camera pixels, radii within five pixels of one another), with their centroid within about three pixels of the visible enemy center.

The final schedule is schedule(2, 8). It uses independent starts with the same fixed opponents. The final negative audit repeats all earlier cases and adds another 192 lookalike checks. All three reports include the same search and selection games. Count that shared training budget once.

## Recommended release gate

Use the [frozen release configuration](pilot.json). The [negative audit](audit.json) found zero activations in 630 off-target games. This is a bounded check and does not guarantee perfect classification. The stricter gate detected 442 of 512 Tri-Trapper games and 510 of 512 Mega Trapper games. The main tradeoff was missed Tri-Trapper releases when frames arrived in bursts.

| Opponent | Equinox wins/losses/draws | Bramble wins/losses/draws | Gain in percentage points, 95% paired interval |
|---|---|---|---|
| Original Tri-Trapper | 106/21/1 | 117/10/1 | +8.59 [3.91, 13.28] |
| Three Tri-Trapper variants | 338/46/0 | 359/25/0 | +5.47 [3.65, 7.29] |
| Original Mega Trapper | 114/14/0 | 125/3/0 | +8.59 [5.47, 11.72] |
| Three Mega Trapper variants | 350/32/2 | 381/2/1 | +7.94 [5.73, 10.03] |
| All | 908/113/3 | 982/40/2 | +7.18 [5.96, 8.45] |

The final candidate changed commands in 336 games. All 640 uninterrupted or regular half-rate cases reproduced Equinox's result, health and duration. Gains came almost entirely from burst and uneven delivery. Training, selection and final validation alone used 4,320 games and 658,695 ticks. Including the preliminary 128-game screen, both earlier validation rounds and all three negative audits, the study ran 9,858 games and 1,757,689 ticks, excluding unit tests and short observation probes.

Integration is an outer wrapper. The shared dispatch must check bramble before surgeTrap. The training code reads the unmodified frozen Equinox model for its baseline.

```js
const cfg = read('season7/bramble/pilot.json').config
const actor = createBramble(cfg, side, createAgent(read('models/equinox.json'), side))
```
