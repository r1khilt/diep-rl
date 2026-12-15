# Cinder learns from later sightings

Play [Cinder Learn](http://127.0.0.1:8090/play/cinderlearn/) with a two-tick bot camera or [Cinder Full](http://127.0.0.1:8090/play/cinderfull/) with a full-rate bot camera. Start `npm run arena` from `rikhil/` if needed. Both rooms give the human a Gunner Trapper and the bot a speed-two Spread Shot.

An existing [Undertow 2](../undertow2/) attention network and GRU predict movement from the visible body and small projectiles. Cinder keeps the original input normalization, clips the resulting target to the physical arena, and recomputes aim using speed-two travel times. The primary version intervenes only after recognizing a Gunner Trapper, observing gaps in delivery and estimating the execution delay. Cinder Full also accepts full-rate streams.

Cinder Learn adapts two six-feature linear models during each round. When the body is visible, it queues short and long forecasts. A subsequent visible position within two ticks of the deadline supplies a label. A missed deadline is discarded. Recursive least squares updates both axes with a 0.99 forgetting factor. Corrections shrink when the target disappears. Each new duel starts with zero residual weights. The network itself remains frozen.

## Measured results

The following simulator screens use identical starts and both seats. A draw counts for half. The alternate pilots are generated variants of the same class.

| Panel | Games per bot | Zenith | Linear motion | Frozen Cinder | Cinder Learn |
| --- | ---: | ---: | ---: | ---: | ---: |
| Four development opponents | 96 | 89.06% | 93.23% | 95.83% | 96.35% |
| 12 additional opponents | 192 | 89.84% | 95.57% | 91.93% | 97.14% |
| One stock opponent, 21 camera settings | 504 | 82.64% | 93.45% | 93.55% | 93.75% |

On the second screen, Cinder Learn won 182, drew nine and lost one. Zenith won 166, drew 13 and lost 13. The paired gain was 7.29 points with a 95% bootstrap interval of 4.69 to 9.90 points over starts. Resampling opponents gave 2.86 to 12.24 points. Linear motion alone came within 1.57 points of Cinder Learn, so the gain over Zenith cannot all be attributed to the neural forecast.

The small ablation on four opponents and different timing settings favored correcting only while the opponent was hidden (87.50% against 83.59% for Cinder Learn). Full-rate Cinder Full scored 98.75% against Zenith's 97.81% in 160 games per bot, with an interval spanning zero for the difference. These are development results in a single matchup.

The [21-setting comparison](../../dashboard/studies.html?study=cindertypical) gave Cinder Learn 463 wins, 19 draws and 22 losses. That is just 1.5 more points over all 504 games than the linear forecast. Since this screen reuses one opponent, its uncertainty over starts cannot measure generalization to different pilots.

The CPU benchmark replayed 5,097 camera frames over five timed passes. Median cost in microseconds per frame was 96 for Zenith, 105 for linear motion, 126 for frozen Cinder and 119 for Cinder Learn. These use the reference pilot. The playable rooms also enable the [shared camera optimization](../zenith/).

## Reproduce

From `rikhil/` run the following to check the results. To replay the complete experiments in a clean checkout, change `report` to `run`.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/cinder/recipe.js report pilot regular change shift typical
node --test --test-concurrency=1 test/cinder.test.js
node season7/cinder/recipe.js cost
```
