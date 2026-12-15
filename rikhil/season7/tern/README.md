# Tern and the timing of a late correction

[Petrel](../petrel/README.md) estimates when a command will take effect from successive observations on a regularly sampled feed. Its original rule protects the late movement specialist even when waiting until that specialist finishes costs a win. Tern changes one rule. When the inferred offset is at least seven ticks, the correction can run alongside late movement. Early uses three and Later uses nine. The mirror and Rocketeer protections stay in place.

## Choosing a threshold

In an [80-game screen](http://127.0.0.1:8765/studies.html?study=terntiming) against mutated variants of Twin, Triplet, Machine Gun and Penta Shot, Early won 59 games, Tern won 57 and Vortex won 32. A [second test](http://127.0.0.1:8765/studies.html?study=ternopener) used the four fixed field pilots. Each faced both seats of eight starts at each delay of one, three, five, seven and nine ticks. A draw counts for half a win.

| Player | Wins / losses / draws | Score | Change from Vortex in points [95% interval] |
| --- | ---: | ---: | ---: |
| Vortex | 93 / 227 / 0 | 29.06% | Reference |
| Frozen | 156 / 161 / 3 | 49.22% | +20.16 [15.00, 25.31] |
| Petrel | 137 / 181 / 2 | 43.13% | +14.06 [9.53, 18.75] |
| Tern | 179 / 139 / 2 | 56.25% | +27.19 [22.19, 32.50] |
| Early | 196 / 121 / 3 | 61.72% | +32.66 [27.66, 37.81] |

These are development panels. The paired bootstrap keeps both seats together within each opponent and setting. Its intervals exclude the uncertainty of selecting among thresholds and hold the four opponents fixed. The large differences here apply to a particular weakness under delayed camera sampling.

## Play and reproduce

Choose Petrel in the [local arena](http://127.0.0.1:8090/) after running `npm run arena` in `rikhil/`. The bot samples every other frame and its inputs wait one tick. The human client runs as usual. The following terminal replay gives both players the same timing. In a clean results directory the last two commands reproduce both panels.

```sh
npm run duel -- 1769735001 Twin lag1 0 60 Vortex
npm run duel -- 1769735001 Twin lag1 0 60 Petrel
S4_MAX_WORKERS=1 node season7/tern/panel.js run timing opener
node season7/tern/panel.js report Vortex timing opener
```

The example is a Vortex loss after 32 seconds and a Petrel win after 32.84 seconds. The arena re-encodes commands at the time of observation and clears the delivery queue at each respawn. Neither controller receives a delay label.

## Three short delays

The [short-delay test](http://127.0.0.1:8765/studies.html?study=ternturning) used twelve new variants across Twin, Triplet, Machine Gun and Penta Shot. Each faced twelve layouts per setting in both seats. The camera updated every other tick. We delayed the input by one or three ticks, or delayed the view by one tick in an open arena.

| Pilot | Wins / losses / draws | Score | Change from Vortex in points [95% interval] |
| --- | ---: | ---: | ---: |
| Vortex | 406 / 445 / 13 | 47.74% | Reference |
| Frozen | 472 / 383 / 9 | 55.15% | +7.41 [4.46, 10.24] |
| Petrel | 617 / 240 / 7 | 71.82% | +24.07 [20.72, 27.37] |
| Tern | 617 / 240 / 7 | 71.82% | +24.07 [20.72, 27.37] |
| Early | 792 / 67 / 5 | 91.96% | +44.21 [41.44, 46.82] |

Early recovered 412 Vortex losses as wins but also changed 36 wins into losses. Tern matched Petrel on every final record. The offset is an estimate from visible events, so the threshold does not directly specify the delivery delay. These results select Early for wider tests.

```sh
S4_MAX_WORKERS=1 node season7/tern/panel.js run turning
node season7/tern/panel.js report Petrel turning
```

## New opponents at odd offsets

In the [transfer test](http://127.0.0.1:8765/studies.html?study=terntransfer), Tern scored 72.66% against 16 new variants of the four target classes. Vortex scored 33.80%, Frozen 68.75% and Petrel 57.76%. Each played 960 games with six layouts per opponent and delay, each from both seats. The Tern gain over Vortex was 38.85 percentage points [36.20, 41.56]. Early was absent from this panel. Use `node season7/tern/panel.js report Vortex transfer` to reproduce the comparison.

## Additional camera delays and new classes

Against [16 variants with delayed camera delivery](http://127.0.0.1:8765/studies.html?study=terndownlink), Tern scored 70.83% versus 22.92% for Vortex, 66.35% for Frozen and 49.38% for Petrel in 960 games each. Tern gained 47.92 percentage points [45.21, 50.68] against Vortex. On [eight other classes](http://127.0.0.1:8765/studies.html?study=ternwide) with three variants each and ten settings, the gain fell to 15.73 points [14.56, 16.90]. In 1,920 games each, Tern scored 65.94%, Frozen 65.39%, Petrel 58.70% and Vortex 50.21%. These intervals retain both seats of each layout within every opponent and setting. Use `node season7/tern/panel.js report Vortex downlink wide` to inspect all four players.

## Delayed cameras on broader fields

Each player faced four starts per opponent and transport in both seats. The five command delays and five mixed delivery settings give 3,840 games per controller on each field. Both seats play with the same transport. These panels use different layouts and opponent distributions.

| Policy | [48 fixed classes](http://127.0.0.1:8765/studies.html?study=ternfield) | [48 evolving pilots](http://127.0.0.1:8765/studies.html?study=ternlines) |
| --- | ---: | ---: |
| Vortex | 51.98% | 42.08% |
| Frozen | 62.33% | 42.68% |
| Petrel | 60.73% | 42.68% |
| Tern | 63.82% | 42.68% |

Tern gained 11.84 percentage points [11.13, 12.58] over Vortex across the fixed field. The gain shrank to 0.60 [0.42, 0.79] on the evolving league. All of the latter gain came from Booster. Among the other eight classes, Tern and Vortex had identical scores. In particular, the league mirrors scored only 33.5% from Tern's perspective. The camera test in [narrow.js](../kittiwake/narrow.js) excludes many mixed silhouettes. Run `node season7/tern/panel.js report Vortex field lines` to reproduce both panels.

## Even delays and ordinary delivery

Petrel and Tern exactly reproduced the Vortex outcomes on 2,688 ordinary comparison games each (95.26%) and 864 even-delay control games each (66.72%). Frozen, an older timing correction without the odd-offset restriction, scored 77.31% on the second panel, a gain of 10.59 points [9.26, 11.86]. A broader correction for even delays deserves a separate comparison. [Inspect the controls](http://127.0.0.1:8765/studies.html?study=terncontrol) or run `node season7/tern/panel.js report Vortex control ordinary`.
