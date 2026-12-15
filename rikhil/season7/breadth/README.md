# Kestrel versus Rook across 48 classes

Kestrel earned **99.34% of available points**, compared with **95.51% for Rook**. The paired gain was **3.83 percentage points** (95% interval +3.66 to +4.01). Six classes explicitly targeted during development accounted for **1,393 of the 1,398.5 extra points**, or 99.6%. Outside those classes, only seven outcomes changed.

| Scope | Games per policy | Kestrel W / L / D | Rook W / L / D | Kestrel points | Rook points | Change, percentage points |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| Entire field | 36,480 | 36,170 / 171 / 139 | 34,682 / 1,480 / 318 | 99.341% | 95.507% | +3.834 |
| Six development targets | 4,800 | 4,784 / 16 / 0 | 3,301 / 1,319 / 180 | 99.667% | 70.646% | +29.021 |
| Other 42 classes | 31,680 | 31,386 / 155 / 139 | 31,381 / 161 / 138 | 99.291% | 99.274% | +0.017 |

One win earns one point and a draw earns half. Kestrel converted 1,317 Rook losses and 180 Rook draws to wins. Eight Rook wins became losses and one became a draw. Of 139 Kestrel draws, 136 reached the time limit and three ended with both players dead.

## What changed

Both actors used level-45 Spread Shot with the same 33 stat points, in server order `0/7/7/7/7/3/2/0`. Kestrel kept Rook's V-trace and Crush settings and added Nettle, the jitter-only Phase option and Transfer with recovery after tick 420. The [Nettle recipe](../nettle/recipe.js) explicitly screens four trap classes, including some of the same field opponents. The [Transfer recipe](../transfer/recipes.js) targets Battleship and Rocketeer. The comparison measures these changes together. It cannot attribute improvement to a single component.

| Development target | Rook losses | Kestrel losses | Point gain per 100 games |
| --- | ---: | ---: | ---: |
| Auto Trapper | 539 | 6 | +67.63 |
| Battleship | 244 | 0 | +30.50 |
| Rocketeer | 205 | 7 | +25.06 |
| Overtrapper | 139 | 3 | +19.44 |
| Tri-Trapper | 108 | 0 | +17.25 |
| Trapper | 84 | 0 | +14.25 |

The gain across these six was +29.02 points (95% interval +27.71 to +30.32). The other 42 form a descriptive sensitivity check. The supplied records cannot establish that their classes, builds or starting seeds were held out from every earlier policy decision. Removing Spread Shot too leaves the same 5.5 extra points across 30,880 games. This is an offline development comparison against scripted pilots. It establishes no blind result or live performance.

## Where Kestrel still loses

| Mode | Kestrel losses | Kestrel points | Rook points | Change, percentage points |
| --- | ---: | ---: | ---: | ---: |
| Standard | 16 | 99.55% | 95.17% | +4.38 |
| Arena | 19 | 99.56% | 95.39% | +4.17 |
| Lag | 71 | 98.94% | 95.98% | +2.97 |
| Open | 52 | 98.95% | 95.38% | +3.57 |
| Physics | 13 | 99.70% | 95.61% | +4.08 |

Lag and open account for 123 of 171 losses. Spread Shot caused the most losses (32), followed by Ranger (14), Mega Trapper (13), Sniper (12) and Skimmer (12). Penta Shot produced the lowest class score at 93.56% due to 97 timeouts in 800 games. Both pilots had the same results against Spread Shot and Penta Shot. The worst individual loss count was six in 32 against Skimmer build 4 under lag. See [results.json](results.json) for the full class table, losses by mode, weakest builds, and paired outcome transitions. Transition rows are Rook wins, draws and losses. Columns are Kestrel wins, draws and losses.

## Schedule and uncertainty

The [field runner](../cross.js) used all 48 reachable classes under the [legal build rules](../builds.js). Forty-five classes have five unique stat allocations each. Smasher, Landmine and Spike have one each, for 228 distinct class/build combinations. Each class starts with its preset. Additional legal builds use `5/7/7/7/7/0/0/0`, `0/7/7/7/7/3/2/0`, `4/7/7/7/5/2/1/0` and `0/7/7/7/4/4/4/0`. Only the last uses an aggressive pilot configuration. The main score weights builds equally. Giving each class equal weight produces 99.37% versus 95.73%, a +3.64-point difference (+3.47 to +3.81).

Each combination used both seats on the same 16 starts per mode, capped at 1,500 ticks or 60 simulated seconds. The [duel settings](../../season6/duel.js) use a 3,000-unit square with symmetric starts in standard mode. Arena changes placement. Lag adds one tick of input delay and one of view delay, with one tick of jitter. Open uses a 4,000-unit square with spread starts. Physics varies reload, motion, damage and projectile speed separately by up to 5%. Seeds begin at 68,500,000 and advance by 10,000 between modes in the order above.

The 228 builds share each starting seed. Only **80 start clusters** support uncertainty estimates. Each of 20,000 paired bootstrap draws resamples 16 whole starts within each mode, keeping both seats and every build together. Intervals describe variation across starts for this fixed field. They omit uncertainty about rival selection, policy tuning and simulator fidelity.

Outside the six targets, six Rook losses changed to wins on four open starts and one Rook win became a timeout on a physics start. The percentile interval for the +0.0174-point gain is +0.0016 to +0.0363. With only five nonzero start differences, that lower bound is fragile. A separate sensitivity calculation flips the signs of the five differences under an assumption of symmetric signs. Four of 32 assignments are at least as extreme in absolute value. This sparse result provides little evidence for a general gain.

## Reproduce without simulation

From `rikhil/` on Node 26, run

```sh
node season7/breadth/report.js
node --test --test-concurrency=1 test/breadth.test.js
```

[paired.json](paired.json) stores the policy snapshots, input and raw source hashes, usage and one compressed byte per matched game. Data are ordered by mode, reconstructed roster, start and seat. Low two bits encode Kestrel, next two encode Rook. Values 0 through 3 denote loss, simultaneous death, win and timeout. The report verifies both reconstructed input hashes and the decoded outcome digest. It recalculates the published statistics without raw logs.

For holders of the four original files, `node season7/breadth/audit.js` also validates `runs/s7/field.json`, `fieldref.json` and their two `-in.json` recipes. It checks rosters, schedules, seat order, outcomes against final health, timeouts, every cell total and both tick totals. The raw logs are required to recheck health and timing. The archive contains no simulated frames. No games were rerun for this report.
