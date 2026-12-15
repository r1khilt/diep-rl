# Leeward

Leeward tests a targeted response to Rocketeer and Hybrid on top of the frozen SextantGRU policy. Both controls, Equinox and SextantGRU, use the same Spread Shot build. The wrapper runs its parent exactly once per delivered observation. All additional inputs come from the rounded camera and public arena size.

## Detection and movement

The detector matches hostile circles of the same radius across successive frames, subtracting camera movement before estimating velocity. Two plausible displacement intervals distinguish persistent rounds from the transient radius of fading pellets. The radius-18 signature identifies Rocketeer. Radius 24 alone is ambiguous with Destroyer and Skimmer, so Hybrid also requires a hostile triangular companion of radius 14.

Once the detector has recent body contact, the controller forecasts the path of each tracked incoming object against nine movement commands. It includes queue delay and player inertia. It estimates deceleration toward cruise speed for Hybrid and adds thrust to slower Rocketeer objects. A lateral movement bias is held until wall pressure or the opponent's velocity favors a change. The policy can accelerate toward the opponent after an observed launch and reduce the lateral bias during that approach. During short occlusions it blends the last body estimate with a reverse projection from an observed projectile. The aim correction times the next staggered group using the Drift lag filter.

## Training and controls

The initial screen uses four starts and both seats per class and channel. Training uses the public Wild first-wave opponent and three independently seeded mutations. Each class receives a separate diagonal cross-entropy search over 16 real-valued parameters. Eight generations each compare one GRU control and nine candidates on five paired starts, capped at 900 ticks. The top three candidates determine the next sampling distribution. One elite is retained and the minimum standard deviation is 11.5% of the allowed range. Selection tests the mean of the generation winners, the last three winners, movement alone and a change to the irregular-delivery gate. It ranks alternatives by wins minus losses and breaks ties by the shaped fitness. Fitness adds a small health-margin term and a speed adjustment to terminal result.

Rocketeer training spans all eight delivery modes. Hybrid training concentrates on short, uneven and burst delivery because the preliminary controls were close to ceiling in regular settings. The final evaluation matches the original and five new mutations per class to both controls in all eight modes, with both seats and a 1,500-tick cap. All ten alternate policies share the Wild code. The 95% bootstrap intervals use whole starting layouts within opponent and channel, weighting the two classes equally. They do not measure uncertainty over arbitrary new opponent algorithms.

## Reproduce

Run sequentially from rikhil after the normal simulator setup. These commands launch one simulation loop at a time.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/leeward/games.js
for id in Rocketeer Hybrid; do
  node season7/leeward/search.js train "$id" 0 8 10 5
  node season7/leeward/search.js select "$id" 0 24
done
node --test test/leeward.test.js
node season7/leeward/evaluate.js audit 0
node season7/leeward/evaluate.js evaluate 0 8
node season7/leeward/evaluate.js report 0
```

The matched array follows schedule(0, 8). Each row contains the three terminal results in Equinox, SextantGRU, Leeward order, then their tick counts in the same order, then the number of changed commands. The audit checks all other first-wave classes on center, sampled, burst and uneven delivery with both seats.

## Selection

On the 48-game Rocketeer selection screen, the best candidate won 44 games against SextantGRU's 42. It was the last generation winner and can intervene in all modes. On the 48-game Hybrid selection screen, the mean winner won 43 against 25. The mean winner tied its version without the irregular-delivery gate because all three selection modes can produce irregular updates. The retained version requires observed jitter, preserving the GRU on the stable feeds.

The [negative audit](audit.json) recorded no detections in 328 games and 117,479 ticks against 41 other classes, including Destroyer, Skimmer and Annihilator. This is a finite check of the first-wave roster. A different build or fading object pattern could still produce an unintended match.

## Frozen evaluation

The [pilot report](pilot.json) includes the selected parameters, paired outcomes, class and mode summaries. Each row below pools the original Wild opponent and five held-out mutations. Numbers in brackets are paired 95% intervals in percentage points.

| Class | Equinox W/L/D | SextantGRU W/L/D | Leeward W/L/D | Gain over Equinox | Gain over GRU |
|---|---|---|---|---|---|
| Rocketeer | 635/127/6 | 609/152/7 | 687/80/1 | +6.45 [3.71, 9.18] | +9.77 [7.10, 12.50] |
| Hybrid | 602/157/9 | 637/125/6 | 732/31/5 | +16.67 [14.78, 18.42] | +12.30 [10.35, 14.19] |
| Combined | 1,237/284/15 | 1,246/277/13 | 1,419/111/6 | +11.56 [9.90, 13.25] | +11.04 [9.38, 12.70] |

On the original opponents, Leeward scored 103.5 of 128 against Rocketeer and 116 of 128 against Hybrid. Restricting to the five new policies per class, the gains over Equinox and GRU were 5.86 and 8.91 points for Rocketeer, and 16.25 and 11.64 points for Hybrid. Results vary by condition. Against original Rocketeer on sampled delivery Leeward scored 12/16 versus 14/16 and 13/16 for the controls.

The detector recognized 1,508 of 1,536 games and actually changed commands in 1,006. The main experiment used 1,600 search, 672 selection and 4,608 evaluation games, totaling 2,364,518 ticks. Including the 256-game preliminary screen and 328-game negative audit gives 7,464 simulations and 2,585,025 ticks, excluding unit tests and short camera probes.

## Integration

Use the whole SextantGRU pilot underneath Leeward. The shared dispatcher should check leeward before sextant and remove only the leeward property when constructing the underlying agent. The standalone invocation is

```js
const model = read('season7/leeward/pilot.json').model
const actor = createLeeward(model, side, createAgent(read('models/sextantgru.json'), side))
```

The unchanged SextantGRU model still controls every other matchup and the prefix before a positive detection. Only this wrapper stack was evaluated.
