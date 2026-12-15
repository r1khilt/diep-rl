# Towline · two consecutive decisions against Factory

A control rule recognizes a Factory only after observing both a square body and an escort. The first choice needs a fresh sighting at or after tick 14. A second fresh sighting at least 82 ticks later can trigger one more choice. Each tactic runs for at most 82 ticks. Outside these windows, the frozen pilot controls the player. The pilot also receives all delivered frames during an intervention.

Each decision gets 32 quantized scalar features and up to six ten-value entity rows. Inputs describe the visible body and escorts, estimated velocities, the current aim and movement, observed releases, our health, arena geometry and build speed. Policy code receives no opponent identity, schedule, simulator state, seat, seed or terminal score.

## Which tactics are worth trying?

The [opening screen](http://127.0.0.1:8765/studies.html?study=towlinetrial) uses the same choice for both decisions, five full-rate settings with four starts per opponent and setting, and both seats. Every policy faces School, Kitehawk and Osprey. Keep leaves the original action unchanged. Screen targets a nearby escort in preference to the body. Guard requires that escort to approach closely. Body always targets the hull. Rush, Left, Right, Wide, Close, Retreat and Split steer without altering aim. Cross combines lateral pressure and body tracking.

| Trial | Games per policy | Keep | Screen | Difference in points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Vortex | 120 | 50.00% | 55.83% | +5.83 [−2.50, +13.33] |
| [Two](http://127.0.0.1:8765/studies.html?study=towlinetwo) | 120 | 62.50% | 64.17% | +1.67 [−6.67, +10.00] |
| [Vortex against six different pilots](http://127.0.0.1:8765/studies.html?study=towlinecross) | 240 | 70.83% | 70.21% | −0.63 [−6.25, +4.79] |

On the [One build](http://127.0.0.1:8765/studies.html?study=towlineone), Screen scored 66.67% versus 68.33% for Keep over 120 games each. On [two-tick delivery](http://127.0.0.1:8765/studies.html?study=towlinehalf) with Vortex, Screen scored 70.83% versus 69.10% in 144 games each. Neither difference excluded a tie.

The first trial suggested keeping Screen and Guard for learning. The six-rival result argues against enabling Screen unconditionally. Draws count for half. The intervals resample paired starts within each opponent and condition and do not correct for the selection of a tactic.

## Collecting alternatives

[tree.js](tree.js) simulates every first action. For each resulting history that reaches the second choice it plays all available continuations. When no further action is possible, only one simulation is needed. Every replay starts from tick zero and verifies the exact decision ticks and feature bytes before accepting a result. This gives a full matrix of scores for the restricted choices with the frozen rival and the given randomness. Future states under other choices belong only to the training data. A new deployed policy must choose before seeing the outcome.

The smoke test ran 36 games. The initial six-action pilot ran 2,422 games on 72 opening seats. Sixty-four openings had at least two different terminal results. That pilot used Keep, Rush, Left, Right, Split and Body. The larger study replaces the last two with Guard and Screen. A large number of informative openings need not imply the visible observations predict which continuation wins.

Run these commands from `rikhil/` with the pinned simulator. The archive contains the small training trees and the evaluation records. The last two commands recollect the trees in a fresh checkout.

```sh
node season7/towline/panel.js report trial two cross one half
node --test --test-concurrency=1 test/towline.test.js
export S4_MAX_WORKERS=1 S4_WORKERS=1
node season7/towline/plan.js run smoke
node season7/towline/plan.js run pilot
```

For a fresh larger collection run `node season7/towline/plan.js run small 0 2` for both starter shards or `node season7/towline/plan.js run train 0 12` for the 12 training shards. Each observation tree stays within one shard and both seats stay together. `node season7/towline/plan.js pack train 0 6 272` builds a local standalone package for the first six shards. Packaging starts no machines and requires no credentials.
