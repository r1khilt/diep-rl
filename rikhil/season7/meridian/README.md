# Forecasting and adaptation together

This is a two-by-two development experiment on top of the same frozen
[Squall](../squall/README.md) and [Lookout](../lookout/README.md)
controller. It changes how that controller reacts to a visible opposing
Spread Shot fan. It keeps one path planner per pilot.

| Controller | Launch timing | Aim forecast |
|---|---|---|
| Beacon | SafeStill | SafeStill |
| Signal | SafeStill | Learned Intercept |
| Compass | Adaptive Flip | Flip |
| Meridian | Adaptive Flip | Learned Intercept |

The comparison checks whether [Intercept](../intercept/README.md)
adds value to the regular [Breakwater](../breakwater/README.md) planner
and the [Flip](../adapt/README.md) version. Both versions of the
learned controller use identical weights. Compass and Meridian can
estimate changed firing periods and wing offsets from their own
visible shots. Their pilot falls back to Snap while it gathers evidence.

The mirror panel pairs each contender with eight related Spread Shot
pilots, across four conditions, 80 starts per condition, and both seats.
There are 5,120 games per contender. Each start is reused for all rivals
and players, so keep the paired outcomes together. The same players also
use the broader primary [Beacon challenge](../beacon/README.md) and
the separate [challengers league](../clash/README.md). These schedules
serve different purposes. Never pool their scores into a win rate.

## Reproduce

From `rikhil/` first prepare the models and then run the mirror panel.

```sh
node season7/meridian/recipe.js
for id in beacon compass signal meridian
do
  node season7/cross.js "meridian-$id" "runs/s7/meridian-$id-in.json" 1201000000 80 1500
done
node --test test/meridian.test.js
```

Use the `beacon-` and `clash-` inputs with the schedules in those
studies for the two other panels. The recipe generates only the three
new sets of inputs for these panels. Generate Beacon's inputs with
`node season7/beacon/recipe.js`.
