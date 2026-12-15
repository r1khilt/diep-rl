# Aster predicts positions near the arena wall

Open [Aster Aim 8](http://127.0.0.1:8090/play/asteraim8/), [Aster 8](http://127.0.0.1:8090/play/aster8/) or [Aster 5](http://127.0.0.1:8090/play/aster5/) in the local simulator. The number is the input delay imposed on the bot. All three rooms also send it every second frame. Human controls run at full rate.

## The wall changed the result

The training simulator allows a body to move 200 world units past the nominal line on each side. See `Arena.ARENA_PADDING` and `Object.keepInArena()` in DiepCustom. Vega clipped its prediction to the drawn edge. Aster Aim lets the predicted target move as far as the physical boundary. Aster Map also learns where its own body will be when a command arrives. Neither policy uses the current true delay or hidden positions.

[The comparison](http://127.0.0.1:8765/studies.html?study=asteredge) uses eight opponents, three starts in both seats and four camera settings. Draws receive half credit. Each pilot uses the same speed-two Spread Shot build for all 192 games. The first three columns use a delayed bot against a full-rate opponent. The fourth delays both.

| Policy | Bot 5 | Bot 8 | Bot 10 | Shared lag5 | Wins / draws / losses | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VegaWide | 62.50% | 31.25% | 27.08% | 97.92% | 105 / 0 / 87 | 54.69% |
| AsterRim | 64.58% | 37.50% | 31.25% | 89.58% | 107 / 0 / 85 | 55.73% |
| AsterMap | 80.21% | 54.17% | 50.00% | 93.75% | 132 / 3 / 57 | 69.53% |
| AsterAim | 81.25% | 56.25% | 47.92% | 100% | 137 / 0 / 55 | 71.35% |

Changing only the target boundary gave the largest gain. The paired 95% interval for AsterAim minus VegaWide is +13.02 to +20.31 percentage points when resampling starts and +3.13 to +33.85 when resampling opponents. These intervals describe a small development comparison with several alternatives. The physical boundary belongs to this simulator. Transfer to the live game is unknown.

On a [separate panel](http://127.0.0.1:8765/studies.html?study=asterpair) with shared delays, AsterMap scored 84.38% against 82.81% for VegaWide in 128 games each. At speed five, AsterMapFive scored 83.59% against 78.91% for Vega.

## Wider comparisons

On a [48-class panel](http://127.0.0.1:8765/studies.html?study=asterwall), the first two feeds delayed only the bot by five or eight ticks. The third delayed both players. All policies played 576 games each. The paired score difference for AsterMap versus VegaWide was +3.47 points with a 95% interval of +1.91 to +4.95. Resampling opponents gave +1.04 to +6.42 points.

| Build | Original | Target boundary only | Both corrections |
| --- | ---: | ---: | ---: |
| Speed two | 87.85% | 91.06% | 91.32% |
| Speed five | 82.29% | 87.41% | 87.59% |

On [48 evolving opponents](http://127.0.0.1:8765/studies.html?study=astermap) with the two bot-only delays, AsterMap scored 64.32% against 62.24% for VegaWide over 384 games per pilot. The paired interval for the difference, −0.26 to +4.30 points, includes a tie. The corrections at speed five raised the score from 54.04% to 57.16%. The [four control settings](http://127.0.0.1:8765/studies.html?study=asterneutral) preserved every result, tick count and health record for both builds. None of these tests established a clear advantage for the combination over the target boundary alone.

## One-sided delays against new pilots

The [follow-up](follow.json) used 48 generated rivals across eight schedules that delayed only the candidate. Each pilot played 3,072 games. VegaWide won 2,489, drew 30 and lost 553 for 81.51%. Aster Aim scored 89.40% and Aster Map scored 89.53%. The gain over VegaWide for Map was 8.02 points with a 95% paired interval from 7.01 to 9.00. Resampling opponents gave a wider interval of 4.39 to 12.34 points. The 0.13-point difference between Map and Aim is small.

## What the online model learned

[Recursive least squares](trajectory.js) predicts the correction to constant velocity. Its ten inputs per axis are velocity, velocity change, the previous firing direction and seven earlier movement commands. The two spatial axes share weights. Each predicted horizon has its own state, reset every game. A target is available only when the corresponding frame arrives. Missing frames discard the pending observation. The model is disabled on irregular and full-rate streams.

These are Euclidean errors in camera pixels, measured on identical frozen action sequences for each method. The two sets use different pilots, opponents and feed settings.

| Frozen pilot | Predictions | Linear mean error | Corrected mean error | Linear RMS | Corrected RMS |
| --- | ---: | ---: | ---: | ---: | ---: |
| VegaWide | 11,334 | 11.19 | 4.53 | 14.40 | 6.83 |
| Vega | 11,904 | 9.51 | 3.37 | 12.27 | 5.09 |

Better motion predictions alone gave little improvement in score. The inference test used 7,685 identical delivered frames and six runs per policy. Median CPU cost per frame was 133.7 µs for VegaWide, 133.6 µs for AsterRim and 140.6 µs for AsterMap, including the base policy.

## Reproduce from rikhil/

Node 26.5 is sufficient for the archived evaluations. Each report prints wins, losses, draws, score, difference and two intervals. The CLI replay below uses a start where AsterAim beat Triplet and VegaWide lost.

```sh
node season7/aster/measure.js report
node season7/aster/measure.js report separate
node season7/aster/recipe.js report first both edge pair wall map neutral follow
node --test --test-concurrency=1 test/aster.test.js
npm run duel -- 2007307010 Triplet arenaFive 0 60 AsterAim
npm run arena
```

To regenerate the recordings, games and timing in a clean checkout, run the following from the same directory.

```sh
mkdir -p runs/s7
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/aster/measure.js run
node season7/aster/measure.js run separate
node season7/aster/recipe.js run first both edge pair wall map neutral follow
node season7/aster/recipe.js cost
```
