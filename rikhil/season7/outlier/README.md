# Outlier

Outlier is an Auto Gunner specialist. Load local.json directly with createAgent. The controller uses the existing Wild camera pilot. The game's built-in class turret acts under simulator rules. The pilot only gets delivered camera observations. Neither labels nor server state enter decisions.

## Training and reproduction

Run these commands from rikhil/ in a clean copy if preserving the published artifacts. The trainer replaces local.json.

```sh
node --test test/outlier.test.js
node season7/outlier/screen.js
node season7/outlier/train.js 1 12 14
node season7/outlier/verify.js 16 1524000000
```

A class screen ran 16 existing Wild policies against Equinox and Orbitals. Each class played both seats on eight starts over standard, arena, open and physics. Auto Gunner won all 16, the highest observed score. Only these two opponents were used for development.

Starting from the Wild first-wave Auto Gunner, each generation kept the original policy and the preceding four leaders and filled the other slots with seeded mutations of legal builds and Wild tactics. All members saw matched seeds and seats. Fitness was terminal result in −1, 0, 1, weighted up to 12% more for faster finishes, plus 0.1 times the difference in final normalized health. A separate rerank evaluated the original, unique generation winners and final leaders for 96 games each. The best non-original scored 90.10%, compared with 86.46% for the original. Across 3,456 evolutionary and reranking games (2,427,712 ticks), the winner changed one point from body damage into maximum health. The selected movement and aim parameters matched the original. Treat this as a build variant of a strong existing strategy. It does not establish a novel control technique.

The class screen used 256 games and 121,739 ticks. An interrupted first generation due to a bookkeeping error used 224 games and 163,964 ticks and was repeated after correction. The 3,456-game count above excludes both.

On a dedicated approved compute worker set S4_DEDICATED=1 and set S4_MAX_WORKERS and S4_WORKERS to the allocated thread count. For a larger search run `node season7/outlier/train.js 4 40 32`. This uses 81,920 generation games plus up to 17,280 reranking games. Run `node season7/outlier/verify.js 64 1526000000` on a separate copy to use fresh starts. This reuses opponent identities, so reserve new opponents for any new independent claim.

## Frozen comparison

The verification seed block is separate from all development starts. Both the original and Outlier play both seats on each of 16 starts per opponent and mode, capped at 1,500 ticks. The four held Spread Shot controllers were excluded from training. Transfer opponents are Wild non-Spread policies whose classes also appeared as candidates during the screen. Draws count half. Paired intervals resample whole starts within modes, using 4,000 bootstrap draws. Per-opponent results are exploratory.

Verification used 2,560 games and 1,710,178 ticks.

| Opponent group | Games per controller | Outlier | Original | Paired gain, 95% interval (percentage points) |
|---|---:|---:|---:|---:|
| Fresh Equinox and Orbitals starts | 256 | 88.48% | 89.84% | −1.37 [−4.30, +1.56] |
| Held Facets, Intercept, Cascade, Venture | 512 | 86.13% | 86.43% | −0.29 [−2.25, +1.66] |
| Other classes | 512 | 44.53% | 44.82% | −0.29 [−1.86, +1.17] |

Keep the original Wild Auto Gunner. The change did not hold up on fresh starts. Both versions are effective counters to the tested Spread Shot pilots but vulnerable to Overlord and Penta Shot. Outlier scored 0.78% against Overlord, 26.17% against Penta Shot, 52.73% against Factory and 98.44% against Predator. These are simulator results only.
