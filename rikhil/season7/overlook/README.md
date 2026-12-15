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
