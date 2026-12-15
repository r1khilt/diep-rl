# Losing sight of an opponent

Overlook replays the 645 games Rapid 5 failed to win on the [published field](http://127.0.0.1:8765/studies.html?study=rapidfield). The replay checks both duration and outcome. It looks for opposing bodies using rounded sizes, including the square bodies of Factory and Necromancer. It counts visible health drops greater than 1% between delivered frames. A lethal hit without another live observation can be absent. These replays add no games to the field total.

Of 431 losses, 14 occurred without the opposing body ever appearing. Across all 645 nonwins, 63 showed damage before the first sighting and 323 showed damage at least 20 ticks after the most recent sighting. These events can overlap. This audit contains only losses and draws. It cannot establish whether absence from view is a cause of losing.

The tracker fits motion to visible round objects, uses the edge of the observed viewport and arena bounds to reject impossible bearings, and forgets old evidence. The actor has access to its own camera and the arena size. It cannot read the seed, delivery mode, opposing class or hidden coordinates.

In the [initial screen](http://127.0.0.1:8765/studies.html?study=overlookscreen), ten policies played the same 96 games. Rapid 5 scored 84.90%. Blindly following the estimated bearing and aiming along it scored only 74.48%. Guard changed movement to avoid incoming tracks while keeping the original aim. It scored 87.50% with a paired difference of +2.60 points [−1.04, 6.25]. The screen selected Guard, Early and Cover for follow-up. No general change has been deployed.

Run from `rikhil/` to verify the records, re-create the audit or run the panel in a clean working directory.

```sh
node season7/overlook/audit.js report
node season7/overlook/recipe.js report screen
node --test test/overlook.test.js
S4_MAX_WORKERS=1 node season7/overlook/audit.js run
S4_MAX_WORKERS=1 node season7/overlook/recipe.js run screen
```

## Follow-up

All three selected changes faced Rapid 5 on three more panels. Each entry is the difference in percentage points from Rapid 5, with 95% intervals from paired two-seat starts. The camera settings and pilots stay fixed during resampling.

| Panel | Games per arm | Guard | Early | Cover |
| --- | ---: | ---: | ---: | ---: |
| [Twelve new variants](http://127.0.0.1:8765/studies.html?study=overlookoutside) | 192 | +1.30 [−1.30, 3.91] | +1.04 [0, 2.08] | −3.65 [−8.07, 0.52] |
| [Ten further settings](http://127.0.0.1:8765/studies.html?study=overlookinside) | 240 | −1.25 [−3.54, 1.04] | −0.83 [−2.08, 0.42] | −7.08 [−9.79, −4.38] |
| [Eight more classes](http://127.0.0.1:8765/studies.html?study=overlookother) | 128 | −0.78 [−3.91, 2.34] | +1.56 [−0.78, 3.91] | +2.34 [−0.78, 5.47] |

Guard lost ground on two of three panels. Early changed only ten outcomes across 560 games. Cover gave up 17 wins on the new settings. None is a reliable replacement. Use `node season7/overlook/recipe.js report outside inside other` to check results or replace `report` with `run` to regenerate them.
