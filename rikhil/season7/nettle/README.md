# Kestrel and the trap counter

[Kestrel](../../models/kestrel.json) combines the fixed action discovered by [V-trace](../vtrace/README.md), the [Crush](../crush/README.md) Factory response, [Phase](../phase/README.md) timing correction, [Transfer](../transfer/README.md) and Nettle. It is a compact hybrid controller. A player chooses Spread Shot before spawning and keeps the same stats throughout the game. The pilot gets the rounded camera, the equipped build and the arena dimension. No part of the controller receives the opponent's name or build, the seed, the actual input delay, or the other player's health.

Nettle recognizes a triangle barrier by observing two consecutive positions of a radius-12 triangle, or by seeing one together with small round escorts. Growing triangle fragments can momentarily have the right radius. Requiring a second observation filters them out. The controller approaches on a tangent, forecasts movement in eight directions, and steers clear of the stationary barrier. It keeps the staggered attack focused on the visible player. Small round escorts select a more cautious approach. All other situations use the underlying controller.

## Evidence

The first screen tried 54 combinations plus Rook on three Auto Trappers, followed by six finalists against 13 Auto Trapper variants. A separate exploratory screen of 228 builds across 48 classes found that Trapper, Tri-Trapper and Overtrapper were also problematic. Expanding the visual gate and comparing the finalists on 22 opponents led to a wider approach for unescorted traps. All three selection screens are separate from the following check.

|Controller|Wins|Losses|Draws|Score|
|---|---:|---:|---:|---:|
|Rook|2,348|1,344|388|62.30%|
|Rook with Nettle|4,027|29|24|99.00%|
|Kestrel|4,028|30|22|99.00%|

The check uses 34 scheduled entries from the selection pools, 12 fresh starts for each of five formats and both seats. Some entries intentionally repeat builds. Scores include half credit for draws. Kestrel's paired gain over Rook was 36.69 percentage points (95% interval +35.07 to +38.28). The bootstrap keeps each start's opponents and seats together within a format. The test asks whether this tactic transfers to fresh positions on a deliberately trap-heavy roster. It cannot estimate how often these counters occur in open play.

In a second engine, Kestrel scored 2,827 wins, two losses and three draws across 59 scripted builds. Its unweighted mean win rate over 32 classes was 99.84%, compared with 97.82% for Rook. Both also beat a single PPO Booster checkpoint in all 128 starts from both slots. **Scripted bots are a weak baseline.** This benchmark checks compatibility with a different engine. Strong camera controllers using the same builds can be much harder opponents. These offline scores cannot establish public-game strength.

[Compact data](../../dashboard/s7-kestrel.json) stores all trap outcomes in order by mode, opponent, start and seat. The second-engine section includes per-class totals and every exception.

## Reproduce from the project directory

```sh
node season7/nettle/recipe.js
node season7/cross.js nettle1 runs/s7/nettle1-in.json 68030000 2 1500
node season7/cross.js nettle2 runs/s7/nettle2-in.json 68100000 6 1500
node season7/cross.js nettle3 runs/s7/nettle3-in.json 68300000 6 1500
node season7/cross.js thorns runs/s7/thorns-in.json 68400000 12 1500
npm run duel -- 69411113 Snare lag 1 60 Kestrel
```

The optional second-engine comparison requires the sibling checkout and the Booster export described in [the training guide](../README.md#evaluation). With those available, run both commands below to reproduce the second evaluation and regenerate the compact data.

```sh
node season7/away-run.js kestrel-away runs/s7/kestrel-away-in.json
node season7/nettle/results.js
```

The recipe also writes `runs/s7/field-in.json` for a separate 228-build evaluation of Kestrel with its full configuration.
