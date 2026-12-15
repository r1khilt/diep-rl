# Petrel

Petrel protects the published Vortex specialists and corrects aim on a narrow timing failure. The improvement appeared on half-rate camera delivery with an odd observed release offset. Standard sampled and burst feeds were unchanged. These results are for simulator duels.

## Deployment

From a client with the published Vortex weights and ordinary agent factory

```js
import {createPlayable} from './season7/petrel/playable.js'
const act = createPlayable(vortexWeights, arenaSide, createAgent)
const command = act(deliveredFrame)
```

Construct one actor per game. The environment supplies only the public arena size, equipped build and delivered frames. The import uses model.json with fixed settings. The study pins the canonical Vortex JSON digest to 0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2. No shared model, registry or default pilot is changed here.

The wrapper reconstructs the Vortex stack using the existing factory for the inner pilot, followed by its Luff and Arc layers. Vortex advances exactly once per new frame. All specialist decisions use their original input proposals. A mirror fan, an active Arc correction or a nonzero Luff choice vetoes every Petrel proposal from then on. The additive allowLateFrom option for other experiments is absent in the frozen model. Petrel leaves movement and fire controls intact and changes only aim. Earlier changes can affect the camera trajectory and hence later specialist choices.

The timing branch retires permanently when two consecutive frames differ by anything other than two source ticks. It needs repeated evidence of incoming light disks, a recent visible target, at least 36 source ticks and four fan calibration points. The estimated offset must persist for six frames and be odd from 3 through 11. At offset three, the candidate assigns the next two possible release ticks equal weight. At longer odd offsets it uses empirical Drift ownership weights. Both routes use the frozen Kittiwake intercept optimizer. The final candidate never invokes the learned irregular-feed tree. The separate Frozen comparison tests the full learned policy directly.

## Development

The first guard compared the original Vortex, Kittiwake's strict.json above Vortex and an additional test of muzzle-to-command agreement. At 48 cases per condition the guard nearly removed the slow-input regression but rejected every correction on a two-tick camera with five ticks input and two ticks view delay. Vortex won 5 of 48 there, while Frozen won 22. We therefore tested stable half-rate feeds over six total delays.

The camera calibration offset tracked the timing shift in all 288 second-stage cases. Vortex won 20, 42, 25 and 1 of 48 at offsets 3, 5, 7 and 9 respectively. At even offsets four and six it won 48 and 46. The phase-aware control won 35 at offset three. Across the observed groups a small grid compared five thresholds for using fixed release weights versus unguarded Kittiwake, retaining Vortex on even offsets. This is a development proxy because the final specialist veto and six-frame stability requirement change trajectories. The selected threshold was three. The decision to test odd offsets out to eleven extends beyond this calibration range.

## Independent results

All three main arms equip Vortex. Frozen applies unchanged Kittiwake after the full Vortex controller. Each evaluation uses both seats, disjoint seeds and a cap of 1,500 ticks. Terminal points give draws half credit. Intervals use 4,000 paired bootstrap draws over starts within each profile. They condition on the opponent mixture. The opponent families here are Triplet, Twin, Penta Shot and Machine Gun, with new mutations for each panel.

| Panel | Vortex W/L/D | Frozen W/L/D | Petrel W/L/D | Petrel minus Vortex in percentage points [95% interval] |
| --- | --- | --- | --- | --- |
| Odd offsets | 123/165/0 | 192/93/3 | 184/102/2 | +21.53 [+15.63, +27.78] |
| Unfamiliar half-rate feeds | 35/157/0 | 126/66/0 | 91/101/0 | +29.17 [+21.35, +36.98] |
| Even offsets | 139/18/3 | 150/8/2 | 139/18/3 | 0.00 |
| Burst | 75/19/2 | 83/10/3 | 75/19/2 | 0.00 |
| Irregular shifts | 146/42/4 | 115/75/2 | 146/42/4 | 0.00 |
| Outside the four families | 112/83/13 | — | 125/70/13 | +6.25 [+2.40, +10.58] |

On odd offsets the seat improvements were +21.18 and +21.88 points. The unfamiliar panel changes the arena, input/view split, or total delay. Petrel gained 29.17 points in both seats. Frozen scored 18.23 points higher than Petrel on that panel. The veto favors specialist continuity and can leave substantially better shots unused. At the most challenging displaced layout Petrel still lost 35 of 48 games. No general solution to high latency is implied.

Unrestricted Frozen gained 8.85 points [+0.52, +17.71] over Vortex on burst. Replacing only the learned tree with Drift produced 79/16/1. Frozen gained 5.21 points [−2.08, +12.50] over this control. That difference remains uncertain. Across six irregular shifts Frozen lost 16.67 points [−23.18, −9.90] against Vortex. Petrel made zero changes in all 448 even, burst and irregular cases. This excludes a guarantee for a channel that begins with many regular two-tick frames and later changes cadence.

The outside panel covers twelve additional field entries plus Vortex itself. Changes occurred in 57 of 208 cases, against Booster, Fighter, Octo Tank, Triple Twin and Ranger. No opponent's aggregate score against Petrel improved in this small sample. The time trial replayed 9,703 frames in 40 Vortex-generated traces. All 1,395 frames with a recorded specialist veto retained the original command. Seven timing passes measured median process CPU of 103.16 μs per frame for Vortex, 104.90 for Frozen and 100.24 for Petrel. Median wall times were 57.54, 61.75 and 58.67 μs respectively. These small differences are host dependent.

## Reproduction

From rikhil/ with the pinned simulator built

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for step in dev phase freeze check transfer cost report; do
  node --single-threaded --single-threaded-gc --v8-pool-size=1 season7/petrel/$step.js
done
node --single-threaded --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/petrel.test.js
```

All transport profiles are in game.js. Dashboard adapter study.js exposes study(k) for odd, unfamiliar, even, burst, irregular and outside. It reconstructs each schedule and verifies raw rows, seat order, terminal HP, scoring and unchanged trajectories. report.json counts 5,064 physical simulations and 2,714,116 ticks including the 40 timing streams once. Repeated inference passes and tests are excluded. All five tests passed.
