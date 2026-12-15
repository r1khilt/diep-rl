# Combining delay corrections

[Squall](../../models/squall.json) starts with [Tempest](../resync/README.md),
then takes the complete [Advance settings](../lee/noisy/candidate.json)
from Lee. Still uses the original frozen Lee settings with Tempest.
These are development candidates. The prior evidence applies to the
individual changes.

The [recipe](recipe.js) fixes the four actors, 16 opponents and 48
starts shared across ten delivery profiles. Each actor plays every opponent
on two layouts in both seats at 1,500 ticks maximum. One profile contains
12,288 physical games. All ten total 122,880 games. A draw scores half
a point. Sharing each seed across layouts, opponents, profiles and seats
makes 48 independent blocks. A comparison must keep each block together.
The separate 4,000-game check reuses Tidal's historical development league.

Run from `rikhil/` after simulator setup.

```sh
node season7/squall/recipe.js
node season7/cross.js clash-squall runs/s7/clash-squall-in.json 632000000 20 1500
for mode in fixed combined clean view input short sampled jitter loss uneven
do
  tag="transfer7-squall-$mode"
  node season7/transfer/stress-run.js "$tag" "runs/s7/$tag-in.json"
done
```

For parallel workers use the [cloud packager](../cloud/README.md) with
entry `transfer/stress-run` and each corresponding input JSON. All
policies are embedded in that file.
