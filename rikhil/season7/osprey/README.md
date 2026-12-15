# Osprey

A camera-only Factory controller. Load a checkpoint with createOsprey(weights, side) from index.js. Both arguments follow the existing Pincer interface. The match runner reads health for scoring only. The controller receives no seed, seat, rival label or simulator internals.

Wind scores movement using projected incoming paths, a discount for friendly cover, pressure and visibility. Evolution mutates the legal build, movement coefficients, the first launch and Quay's shared cursor. Late adds a group planner from tick 72. It inverts the three steering zones to find cursor candidates and balances minion separation against firing alignment. Gate warms Wind in parallel with Early and switches permanently to Wind when three small hostile rounds appear together.

## Reproduction

From rikhil with Node supporting import.meta.main, run the following sequentially. S4_MAX_WORKERS defaults to one. Logs and JSON go to runs/s7. For exact downstream comparisons the final two scripts load frozen selections from this directory.

```sh
for stage in run first warm train select escort-test check gate
do
  node season7/osprey/$stage.js || exit 1
done
node --test test/osprey.test.js
```

The 264-game chassis survey favored Factory over the tested Overlords on wins against Equinox. Releasing primary control throughout lost all 32 games. The 352-game control sweep and 384-game movement sweep preceded nine generations of 18 policies with 16 games each. The 1,024-game reselection and 728-game cursor study completed 5,344 exploratory games. Selection uses score, worst mode and remaining health. Only Equinox drove these searches.

The 1,080-game follow-up (report.json) used six fresh starts per opponent and mode, both seats, up to 1,200 ticks. Wind won 93/180 against Equinox, Solstice and Tidal versus 65/180 for Early. Against Atlas and Maple it fell to 10/120 versus 49/120. Late scored 166/360 overall, Wind 163/360 and Early 174/360. This motivated Gate. These rivals informed development, so the next comparison measures fresh starts against familiar opponents.

## Frozen Gate checkpoint

local.json is Gate. Across ten new starts per cell with both seats (standard, arena, open, lag and physics), Gate finished 308 wins, 4 draws and 288 losses versus Early's 284 wins, 9 draws and 307 losses. Counting draws as half, the gain was 3.58 percentage points (95% bootstrap interval +0.50 to +6.50, 4,000 resamples of paired starts within opponent and mode). See gated.json. The 1,200 games bring total simulation to 7,624 games.

Against the three Spread Shot rivals Gate scored 116.5/300 versus 95/300. It matched Early's aggregate against each of Atlas, Maple and Flank. The perfect 100/100 against Flank lifts both overall averages considerably. This is a relative improvement and still a losing matchup against Spread Shot. No blind or live-game claims.
