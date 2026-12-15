# Corral · coordinating Overlord drone contact

**The best evidence is for a specific timing condition.** On two fresh sets of Northstar starts in a 4,000-unit open arena with every other frame sampled and three ticks of input delay for both players, [Corral](local.json) went 28–4–32 and [Maple](../../models/maple.json) went 26–4–34. Corral won 12 of Maple's 34 timeout assignments and lost one. It also surrendered some games Maple had won. The net gain is uncertain. At full rate, both pilots struggled.

## Results

The [primary plan](protocol.md) tests a frozen controller on 16 starts in both seats at a 1,500-tick cap. Additional modes have six starts each. [Intercept](../intercept/local.json) and [Northstar](../../models/northstar.json) produced identical compact records for both Overlord policies across **all 136** matched opponent assignments. This table applies separately to both opponents. Counting each twice adds no new evidence.

| Open-arena condition | Maple W–L–D | Corral W–L–D |
| --- | ---: | ---: |
| Stride 2, input delay 3 | 13–2–17 | 13–1–18 |
| Full rate, no extra delay | 1–11–0 | 0–10–2 |
| Stride 2, input delay 2 | 0–11–1 | 1–11–0 |
| Input 1, view 1, jitter 1 | 1–8–3 | 0–7–5 |

In the [primary comparison](confirm.json), Corral converted five of Maple's timeouts to wins without converting any into losses. Of Maple's 13 wins, Corral kept eight, drew four and lost one. Both Maple losses became Corral draws. Win-rate change was 0.00 percentage points [−18.75, +18.75], and score change was +1.56 [−10.94, +14.06].

The [exploratory follow-up](follow.md) asked whether Maple could secure early wins before handing control to Corral. A [six-start screen](late.json) chose a switch at tick 750. In [16 more fresh Northstar starts](follow.json), the switch scored 9–2–21 versus Maple's 13–2–17 and Corral's 15–3–14. **Keep Corral active from the start** for any further work on this timing condition.

Pooling just the two independent comparison sets for the unchanged Maple and Corral controllers gives +3.13 percentage points in win rate [−10.94, +17.19] and +1.56 in score [−7.03, +10.16]. This is a descriptive follow-up. The initial 16 starts remain the primary comparison. Intervals resample complete paired starts 4,000 times. A draw earns half a point. Displayed counts are local simulator outcomes. Live-game timing and outcomes remain unverified.

## Strategy

Corral retains Maple's legal 1/7/7/7/7/1/3/0 Overlord build, launch cadence and movement. The frozen Oracle and Pilot networks continue to receive each delivered frame. No game state, opponent identity, seed, opponent health or delay setting reaches the actor. It tracks intact friendly triangles at the visible camera radius and reconstructs velocity from rounded positions, carrying a short history of the rival after losing sight.

The [contact scorer](impact.js) considers the original cursor plus six new cursor positions around a moving intercept. Each tracked drone retains part of its prior velocity under drag, then accelerates toward the proposed cursor. The scorer projects the opposing body along its motion and away from the leading drone. It rewards each drone's closest predicted approach and adds a separate reward for contacts concentrated in the same two-tick slice. It holds movement fixed. The selected model engages when at least one tracked drone is within 235 normalized pixels of the rival. The proxy ignores collisions and hostile shots. Actual duel outcomes drive search and assessment.

## Development and scale

* [Baseline](base.json) and the [paired timing survey](clock.json) found strong timing sensitivity. In the survey Maple went 0–5–3 at stride 2 with two ticks of input delay and 1–0–7 with three. With five ticks of input delay and one of view delay it won all eight. That easier setting was excluded from confirmation.
* [Initial maneuvers](probe.json), [wider staging](wide.json) and [Maple movement](maple.json) tested gathering the drones on a clear flank, waiting for a second wave, using alternate steering, and staying in a narrow visibility band. Gathering raised peak concentration but left the body exposed. The [contact screen](contact.json) shifted to steering only the final approach.
* The [pilot search](search.json) played two ten-candidate rounds on common starts, then the four survivors and Maple on a disjoint shortlist. It ranks wins minus 0.4 losses per game with small terms for damage and simultaneous close approaches. Maple led the shortlist. The top Corral variant was frozen anyway for independent testing. The ten checked-in stages cover **1,726 simulated games and 1,059,447 ticks**, excluding spot checks, an interrupted development attempt and tests.

## Reproduction

Run from `rikhil/` with the pinned simulator and Node 26. The supplied pool dispatches Corral directly. A shared loader should check `weights.corral` before `weights.oracle` and use `createCorral(weights, side)` from `index.js`. The standalone pool uses the normal transport receiver. The tests compare it to the reference adapter on three profiles.

```sh
node --test test/corral.test.js
node season7/corral/replay.js
```

The replay verifies all search rankings, the frozen model, paired confidence intervals, duplicate checks and late-switch results from ordered compact records. Each record stores signed outcome, duration, timeout bit, enemy damage dealt and taken, final health-fraction margin, peak visible drones within 250 and 105 pixels of the rival, ticks with four or more within 250 and number of staged attacks. Drone counts use the opponent's delivered camera in the evaluator. Repeated frames affect the tick count. Attack count is specific to the early staging experiment. Search and confirmation apply joint scoring continuously.

To regenerate the studies, save stdout from `base.js`, `probe.js`, `wide.js`, `clock.js`, `maple.js`, and `contact.js` under matching JSON filenames in this directory. The timing survey reuses starts across profiles, while the other panels allocate separate starts per condition. The main experiment uses the following commands.

```sh
node season7/corral/search.js > season7/corral/search.json
node season7/corral/confirm.js season7/corral/search.json model > season7/corral/local.json
node season7/corral/confirm.js > season7/corral/confirm.json
node season7/corral/late.js > season7/corral/late.json
node season7/corral/follow.js model > season7/corral/half.json
node season7/corral/follow.js > season7/corral/follow.json
```

The example below specifies a larger run on a dedicated worker host. No remote job was launched for this study. The large recipe uses seven rounds of 64 candidates and a ten-model shortlist plus Maple, totaling 13,160 training games. The separate four-profile evaluation below uses 64 new starts per profile and 2,048 games. Keep the three-worker default for local reproductions. Scale only on a host with the required capacity and use disjoint starts within [1290000000,1300000000).

```sh
export S4_MAX_WORKERS=24 S4_WORKERS=24
node season7/corral/search.js large 1291000000 24 > runs/s7/corral-search.json
node season7/corral/confirm.js runs/s7/corral-search.json model > runs/s7/corral-player.json
node season7/corral/confirm.js runs/s7/corral-search.json fresh 1292000000 64 24 > runs/s7/corral-fresh.json
```
