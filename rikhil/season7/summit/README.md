# Summit

[Summit](../../models/summit.json) combines Kestrel, a camera-based
[Skimmer response](../wild/guard/README.md) and the
[Sync timing correction](../transfer/latency/README.md).
We evaluated each component separately and together, always using the
same opponent, starting position, seat and simulation rules.

## Component comparison

Each policy played 3,840 games, with 32 new starts per condition, five
conditions, 12 rivals and both seats. A win earns one point, a draw half.
The five conditions are standard, arena, lag, open and physics. The
[record](summary.json) preserves all paired outcomes.

| Controller | Wins | Losses | Draws | Points | Skimmer wins in 960 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kestrel | 2,631 | 542 | 667 | 77.20% | 614 |
| Sync | 2,641 | 532 | 667 | 77.46% | 614 |
| Sweep | 2,907 | 269 | 664 | 84.35% | 890 |
| Summit | 2,917 | 259 | 664 | 84.61% | 890 |

The full policy gained 7.41 percentage points over Kestrel [6.64, 8.23].
Three of the twelve rivals were Skimmers. They account for 276 of the
286 additional wins. The other nine rivals combined gained only 0.35
points. Intervals resample starting positions within each condition.

## Timing sensitivity

A separate 18,432-game study used two layouts and 24 new starts, testing
each of four delivery profiles on those same starts. Each cell below
combines 1,152 games. Fixed means two ticks of input delay and two ticks
of view delay. Combined also adds jitter and burst losses.

| Profile | Kestrel | Sync | Sweep | Summit |
| --- | ---: | ---: | ---: | ---: |
| Clean | 75.65% | 75.65% | 83.68% | 83.68% |
| View delay only | 75.22% | 75.22% | 60.29% | 60.29% |
| Fixed | 27.60% | 39.58% | 27.78% | 39.76% |
| Combined | 41.54% | 49.31% | 48.78% | 56.55% |

The view-only regression is severe. The original Skimmer controller
assumes a constant two ticks to the visible release at full camera
cadence. A delayed but regular camera can violate that assumption.
The original Summit remains frozen for comparisons.

## Harder mirrors

The [second panel](hard.json) used eight Spread Shot rivals and four
other rivals. Its 12,000 games used 20 fresh starts per condition.
Ridge adds Duelist's opening decision to Summit.

| Controller | Wins | Losses | Draws | Points |
| --- | ---: | ---: | ---: | ---: |
| Kestrel | 1,202 | 304 | 894 | 68.71% |
| Surge | 1,573 | 452 | 375 | 73.35% |
| Duelist | 1,569 | 445 | 386 | 73.42% |
| Summit | 1,295 | 213 | 892 | 72.54% |
| Ridge | 1,662 | 354 | 384 | 77.25% |

Ridge gained 8.54 points over Kestrel [7.04, 10.10]. Its loss rate also
rose by 2.08 points [0.63, 3.46]. This matters when deciding whether
an aggressive controller is worth deploying. The next league adds
[Helm](../ripple/README.md) to that comparison.

## Reproduce

```sh
node season7/summit/recipe.js
node season7/cross.js summit runs/s7/summit-in.json 630000000 32 1500
node season7/transfer/stress-run.js transfer7-summit runs/s7/transfer7-summit-in.json
node season7/summit/report.js
node season7/summit/hard.js prepare
node season7/cross.js summit-hard runs/s7/summit-hard-in.json 631000000 20 1500
node season7/summit/hard.js
```
