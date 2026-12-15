# Ballast · changing the build

Moving every speed point into health and body damage looked attractive against recent Spread Shot and Factory policies. The same setup drew too often on a 48-class test. We kept it as a difficult opponent and retained faster builds for general play.

Each build spends exactly 33 legal points on the server. The frozen Windrose controller keeps its original timing constants for the Plain arms. This isolates what happens when a strong controller drives a different build. It also means some control assumptions can be wrong, especially at low speed.

## First comparison

The six opponents were Windrose, Orrery, Triplet, Auto 5, Kitehawk and Factory. Everyone played two new starts per opponent and setting with both seats, six settings and a 1,200-tick horizon. The screen compared 17 players, including the control. Results below weight opponents equally. They are selection evidence.

| Player | Stats in server order | W / L / D | Score | Gain over Windrose in points with 95% interval |
|---|---|---:|---:|---:|
| Windrose | 0/7/7/7/7/3/2/0 | 72 / 42 / 30 | 60.42% | Reference |
| Plain6 | 0/7/7/7/6/4/2/0 | 85 / 26 / 33 | 70.49% | +10.07 [4.51, 15.63] |
| Plain2 | 0/7/7/7/2/6/4/0 | 78 / 14 / 52 | 72.22% | +11.81 [7.29, 15.97] |
| Plain0 | 0/7/7/7/0/7/5/0 | 76 / 9 / 59 | 73.26% | +12.85 [7.64, 17.71] |

A separate arm estimates how far a moving opponent could go during the additional travel time. It changes only aim. At speed zero this scored 67.01%. Adding constant pressure improved the number of wins but raised losses to 57. Against Windrose alone, Plain0 won eight, lost one and drew 15, whereas the pressure arm won five and lost 19. Against Triplet, Plain0 drew 21 out of 24.

## Broader test

Each controller played 1,536 fresh games with 48 opponents, eight settings, both seats and a 1,500-tick horizon. The change in opponents, delivery settings and horizon means differences between the two experiments cannot be attributed to a single cause.

| Player | W / L / D | Score | Gain over Windrose in points with 95% interval |
|---|---:|---:|---:|
| Windrose | 1,379 / 110 / 47 | 91.31% | Reference |
| Plain6 | 1,373 / 86 / 77 | 91.89% | +0.59 [−0.42, 1.60] |
| Plain3 | 1,299 / 54 / 183 | 90.53% | −0.78 [−1.82, 0.33] |
| Plain0 | 1,155 / 59 / 322 | 85.68% | −5.63 [−6.71, −4.56] |

Draws earn half credit. The intervals resample starts inside each fixed opponent and setting, with both seats together. Only two starts per cell means the uncertainty estimates are rough. Plain6 cut the loss count by 24 but its overall gain is uncertain.

## Reproduction

All scripts run from `rikhil/` after [setup](../../README.md#setup).

```sh
node --test test/ballast.test.js
node season7/ballast/recipe.js report screen scout
node season7/ballast/recipe.js show
```

In a clean copy, `S4_MAX_WORKERS=2 node season7/ballast/recipe.js run smoke screen scout` regenerates the three panels. The optional [viewer](http://127.0.0.1:8765/studies.html) lets you inspect individual cells.

At each speed we initialize the remaining durability allocation by maximizing (5 + body damage level) × (138 + 20 × health level) subject to legal stat limits. This approximates a stationary trade. The simulation still determines all damage and results. The travel-time correction inverts an approximate drag curve over four Newton updates and caps the adjustment at 0.36 radians. It uses delivered camera positions only.
