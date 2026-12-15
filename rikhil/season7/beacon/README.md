# Beacon and Forecast

Both controllers use Squall, [Snap](../lookout/README.md) for streams on regular half-rate cameras and [Breakwater](../breakwater/README.md) for visible Spread Shot fans. Beacon uses only observed projectiles for the opposing fan. Forecast also predicts new releases. These are experimental combinations. Individual specialist scores do not establish that the combinations win a broader league.

From `rikhil/` use either room in the [local arena](http://127.0.0.1:8090/) after starting `npm run arena`, or replay a duel offline.

```sh
npm run duel -- 1200800000 Direct standard 0 60 Beacon
npm run duel -- 1200800001 SafeStill physics 1 60 Forecast
```

The recipe writes the two portable policies and prepares a shared development test of four players. Each faces 17 opponents on 40 starts in both seats under six conditions. The field deliberately includes related or identical actors. This measures robustness to the chosen specialists.

```sh
node season7/beacon/recipe.js
for id in tidal squall beacon forecast
do
  node season7/cross.js "beacon-$id" "runs/s7/beacon-$id-in.json" 1200000000 40 1500
done
```

The [historical challenger panel](../clash/README.md) uses a different schedule. We keep its results separate.
