# Polar

[Polar](../../models/polar.json) is an experimental Spread Shot controller for offline level-45 play. It combines three responses on top of [Aurora](../../models/aurora.json). Its build is 0/2/3/7/7/7/7/0 in game order. Try it in the [local arena](http://127.0.0.1:8090/) or run a match from `rikhil/`.

```sh
npm run duel -- 1340900000 Direct standard 0 60 Polar
npm run duel -- 1340900001 Quay open 1 60 Polar
```

## What it sees

The agent receives its own rounded camera stream and public map size. [Squint](../squint/README.md) estimates movement from delayed Spread Shot sightings using the larger [scaled fit](../squint/scaled.json). [Guarded Lens](../lens/README.md) uses the original trained network for Streamliner and checks for simultaneous releases from turrets. [Bastion](../bastion/README.md) can take over on a regular two-tick camera against Factory. Each response runs the underlying controller on every delivered frame, including frames where its own correction will win. The dispatcher applies Squint first, then Guarded Lens and finally Bastion. None receives the match configuration.

## Should a long gap turn off forecasting?

A small earlier comparison suggested a [burst-loss regression](../focus/README.md) against steering variants. We tested three possible reactions on Aurora. [The paired screen](gaps.json) used 192 fresh starts in both seats, four steering variants and six timing profiles. It cost 1,920 games and 1,033,360 ticks. Every player saw the same transport settings on a given start. Each missed sample leaves existing input packets in flight.

| Setting | Wins | Losses | Draws | Score | Full forecast minus setting, points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aurora | 232 | 144 | 8 | 61.46% | +13.28 [7.94, 18.49] |
| Pause 20 ticks after a gap of at least 5 | 263 | 114 | 7 | 69.40% | +5.34 [1.17, 9.38] |
| Stop on a gap of at least 6 | 260 | 115 | 9 | 68.88% | +5.86 [2.47, 9.24] |
| Stop on a second gap of at least 5 | 269 | 107 | 8 | 71.09% | +3.65 [−0.13, 7.29] |
| Keep the forecast | 284 | 94 | 6 | 74.74% | Reference |

The 64 games per actor with burst loss gave the forecast 44 wins and 20 losses against Aurora's 40 and 24. The gain of 6.25 points [−4.69, 17.19] is inconclusive on its own. We retained the continuous forecast. The previous test used Northstar and different starts. The change in direction could reflect opponent interactions or sampling noise. We have no evidence that camera gaps alone are sufficient to decide when to turn it off. Intervals resample both seats together within each opponent and mode 4,000 times.

## Locked development design

The [recipe](recipe.js) and test pin the model and matchup digests. Twenty opponents include five Spread Shot, three Factory, two Streamliner and ten other classes. The [first Wild wave](../wild/first-wave.json) supplies the long-range and multi-directional specialists. The primary comparison covers eight conditions with 32 independent starts per opponent and condition, both seats and a 1,500-tick limit. That gives 5,120 starts and 20,480 games. Draws earn half a point. The main estimate weights each of the 13 classes equally, then opponents equally within each class. A second estimate gives each opponent equal weight. The 95% intervals resample complete starts within each fixed opponent and condition.

A separate local-only check pairs both controllers on 384 starts against 12 opponents in a second simulator, capped at 2,250 ticks. Its native and settled camera variants share starting coordinates. Analyze them separately. The 640-game packaging check uses a shortened 150-tick horizon. It verifies deployment only. This development panel, the historical leaderboard and the reserved final all have distinct purposes.

## Results

On the [20,480-game primary comparison](paired.json), Polar scored 72.43%
to Aurora’s 68.90%, a gain of 3.53 points [3.25, 3.80]. Its gain on the
[separate simulator](../solstice/README.md) was 7.86 points [6.28, 9.46]
with the native camera. Swapping in the larger [Lens forecast](../lens/paired.json)
gave only +0.28 points [−0.82, 1.37] against Streamliners, so Polar keeps
the original Lens weights.

## Cost

We generated 16 Aurora camera streams against Intercept, a wide-view Streamliner, Quay and Auto 5. Each controller replayed the same 3,807 frames in six timed passes after one warm-up. [Recorded CPU time](cost.json) per frame was about 116 microseconds for Polar and 79 for Aurora at the upper median pass. The 95th percentile of elapsed time per frame was 332 microseconds for Polar and 188 for Aurora. These are local observations under load. Construction and simulation were outside the timer. The frames are generated off-policy, so they do not measure end-to-end network latency.

## Reproduce

```sh
node season7/polar/recipe.js
node --test test/polar.test.js
node season7/polar/gaps.js
node season7/polar/cost.js
for i in 0 1 2 3
do
  node season7/polar/bench.js "polar-wave-$i" "runs/s7/polar-wave-$i-in.json"
done
node season7/polar/report.js
```

To repeat the sibling check with the adjacent checkout available, run `node season7/polar/away.js full`. That code compiles the sibling engine in local memory. The returned records include a short digest of the spawn coordinates. No sibling sources or policies are part of the cloud run.

For a fresh disposable worker package, run the following from `rikhil/` after the recipe. The [cloud instructions](../cloud/README.md) cover spending limits and cleanup.

```sh
S7_STANDALONE=1 node season7/cloud/pack.js cloud-polar polar/bench runs/s7/polar-wave-*-in.json
```
