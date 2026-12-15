# Pincer · timing a Factory reinforcement

**The simpler escape was the strongest tested Factory variant.** The learned reinforcement produced six more wins than the class-matched baseline in 96 standard games against Tidal but one fewer than [Early](early.json). None achieved a winning record. The [independent comparison](confirm.json) used 1,500 ticks, fresh starts and both seats.

| Rival and layout | Balanced Quay | Early | [Learned reinforcement](armed.json) |
| --- | ---: | ---: | ---: |
| Tidal, standard | 27–69–0 | 34–62–0 | 33–63–0 |
| Beacon, standard | 27–69–0 | 34–62–0 | 33–63–0 |
| Intercept, standard | 27–69–0 | 34–62–0 | 33–63–0 |
| Tidal, arena | 6–26–0 | 12–20–0 | 7–24–1 |

Entries are wins, losses and draws. Beacon and Intercept each repeated Tidal's outcome, duration and both final health values on **all 288** standard assignments across the three Factory pilots. This gives 48 distinct standard starts. The repetition provides no evidence of transfer to a different playing style.

With draws worth half a point, the learned pilot gained 6.25 percentage points over Quay (paired 95% interval −3.13 to +16.67) and lost 1.04 points against Early (−12.50 to +10.42). Early gained 7.29 points over Quay (−4.17 to +18.75). The fraction of standard game ticks where only Factory could see the rival changed from 9.63% with Quay to 12.43% with Early and 12.12% with learned reinforcement. Differences in survival time also affect these fractions.

On 16 separate arena starts, Early gained 18.75 points over Quay (+3.13 to +37.50) and learned reinforcement gained 4.69 (−9.38 to +18.75). This smaller layout check is exploratory. Intervals use 4,000 bootstrap samples of complete paired starts. All eight stages counted 5,196 local simulated games and 1,046,018 ticks. No live-game result is implied.

## Class and controls

The [short survey](survey.json) played seven pilots on six common Tidal starts in both seats with a 790-tick limit. Balanced Quay finished 6–6. Formation, both Overlord pilots, Skimmer and Hunter each lost all 12. Auto Gunner drew ten and lost two. This selected Factory and [Balanced Quay](../quay/balanced.json) as the baseline. It was the only pilot to earn a win on that screen.

All Factory comparisons after the survey use 5/7/7/7/7/0/0/0 stats. The pilot receives the rounded camera, its build and the public arena side. It never receives opponent ID, true health of the other player, seat or seed. The evaluator uses final health as a small secondary training signal. To measure one-sided visibility it compares both cameras outside the actors.

* Quay already handles the shared cursor, steerable minion formation and tracking of staggered turret aim. Formation previously tried an eight-direction dodge, and Flank tried vertical standoff with Streamliner. Pincer keeps Quay running and tests an opening move to create visual separation. It models eight routes under drag to an axis-specific target, weighing predicted overlap with projectiles, wall room and the cost of losing sight of the rival. The surviving movement change, Early, uses a vertical target during the first 30 ticks and returns to ordinary Quay afterward.
* The Factory launches one new unit about every 24 ticks until it reaches capacity. The new reinforcement rule reserves a **single cursor command** near each predicted opening release. It can aim centrally, to either side of a congested lane, or briefly use a wide birth angle. This can change the existing minions' common aim and body recoil as well as the newly spawned unit's direction. The experiment cannot separate those effects. Every command uses primary fire.
* The learned policy makes one choice on the first multiple of 24 from ticks 24 through 96 with a friendly minion, recent rival sighting and a visible hostile round or round minion. It uses projected pressure on three lanes, friendly wing counts, speed and heading, health, range, bearing and wall position. Its six actions keep Early unchanged, point at the rival, aim into a clearer lane, steer to a shallow flank, cover the busier side, or briefly take a wide flank. Some options issue their commands two ticks before a predicted release, starting with the following cycle. The timing screen compares these against commands on the nominal release tick. Release assignments are estimates, particularly after the unit limit is reached.

## Training

1. [Strip](strip.json) screened 12 motion settings and Quay. [Choice](choice.json) used 20 new Tidal starts to check ten options. Wind led at 17–22–1, versus 9–31 for Quay. The [larger opening collection](train.json) did not repeat the Wind gain. In 128 new starts with both seats, Quay finished 99–156–1, Wind 84–169–3 and Early 117–138–1. The [opening model](local.json) picked Early on every saved decision. A learned opening gate added no value on these starts.
2. The [first release screen](launch.json) and [aligned screen](aligned.json) compared offsets and deployment angles. The [second training collection](arm.json) uses Early in every branch up to the decision. On 112 starts in both seats, 152 decisions changed at least one outcome across six branches. Only these informative rows fit the trees. Validation retains every start. There is no privileged assessment of a position at inference time.
3. Both fits train multi-output regression trees on the branch reward minus the mean over alternatives at that exact decision. The reward is half the signed outcome plus 0.07 times the final health-fraction difference. Each boosting step fits the current residual with shared splits and a separate leaf update per action. Five-fold selection keeps both seats together. The [reinforcement fit](arm-fit.json) chose 80 depth-one trees. Its pooled held-out predictions scored 98–126–0, compared to 84–137–3 for Early and 94–129–1 for the best constant arm. Refit performance of 134–88–2 is in-sample. The cross-validation folds influenced model choice, so the [confirmation plan](protocol.md) requires new starts.

## Reproduction

From `rikhil/` with the pinned simulator and Node 26, run the following. The replay command refits from saved decision vectors and independently reconstructs all confirmation summaries. Each training record contains seed, seat, camera vector and six triples of [signed outcome, duration, health margin]. The second collection reuses the reference result for any game that never reaches the intervention. The ordered confirmation tuples are [signed outcome, duration, remaining player health, remaining rival health, one-way visibility ticks, visible rival ticks] with seats 0 then 1 per start.

```sh
node --test test/pincer.test.js
node season7/pincer/replay.js
```

To regenerate ledgers, run these stages in order, saving stdout under the name indicated. Simulation stages use up to three workers.

```sh
node season7/pincer/survey.js > season7/pincer/survey.json
node season7/pincer/strip.js > season7/pincer/strip.json
node season7/pincer/choice.js > season7/pincer/choice.json
node season7/pincer/collect.js > season7/pincer/train.json
node season7/pincer/fit.js > season7/pincer/tune.json
node season7/pincer/fit.js season7/pincer/train.json model > season7/pincer/local.json
node season7/pincer/launch.js > season7/pincer/launch.json
node season7/pincer/launch.js aligned > season7/pincer/aligned.json
node season7/pincer/arm.js > season7/pincer/arm.json
node season7/pincer/fit.js season7/pincer/arm.json > season7/pincer/arm-fit.json
node season7/pincer/fit.js season7/pincer/arm.json model > season7/pincer/armed.json
node season7/pincer/confirm.js > season7/pincer/confirm.json
```

Both `arm.js` and `collect.js` accept a start seed and number of starts. Keep new training outside all saved panels within [1250000000,1260000000). For example, `node season7/pincer/arm.js 1251000000 1024` generates up to 12,288 full outcome branches. Pass the resulting JSON path as the first argument to `fit.js`. The second argument `model` emits a controller suitable for `createPincer(weights,side)`. The controller also has a Quay field and must be dispatched before the ordinary Quay pilot. The supplied Pincer simulation pool handles this directly. The Early artifact is the serialized result of calling `policy(configs.Early)` from `pool.js` and `choice.js`.
