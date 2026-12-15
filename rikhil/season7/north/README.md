# Northstar and Aurora

[Northstar](../../models/northstar.json) combines [Signal](../meridian/README.md)
with [Coastline](../drift/README.md). [Aurora](../../models/aurora.json) starts
from Meridian instead. Both use the frozen [Intercept](../intercept/README.md)
motion network. Meridian changes its underlying timing logic when the visible
cadence shifts. Coastline observes every frame and can take over on an uneven
camera stream. Both controllers infer conditions from visible play.

On the shared development board Aurora scored **93.70%** with 3,668 wins,
172 losses and 160 draws. Intercept scored 93.525% and Northstar 93.50%.
The Aurora advantage over Intercept was +0.175 points with a paired
95% interval of −0.60 to +0.95. Its +0.20 over Northstar had an interval
of −0.05 to +0.46. There is no clear winner among the three. All changes
from Northstar to Aurora arose in Spread Shot matches with altered physics.
The standard delay setting on this board does not cover long delays or
bursts of missed frames.

## Reproduce

The first command writes both public actors and local simulation inputs.
The two league commands replay the 4,000-game development schedule each.
The last loop runs a separate diagnostic with both seats of 36 starts per
condition and opponent, 5,184 games per actor. Repeated layouts across
opponents stay together in the analysis. The roster includes Intercept,
so this is a development exercise.

```sh
node season7/north/recipe.js
export S4_MAX_WORKERS=5
node season7/cross.js clash-northstar runs/s7/clash-northstar-in.json 632000000 20 1500
node season7/cross.js clash-aurora runs/s7/clash-aurora-in.json 632000000 20 1500
for id in aurora intercept northstar signal beacon tidal
do
  node season7/cross.js north-$id runs/s7/north-$id-in.json 1260500000 36 1500
done
npm run duel -- 1260500000 Intercept standard 0 60 Aurora
```
