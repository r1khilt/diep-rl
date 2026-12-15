# Vesper

Vesper makes one late tactical choice against Auto Trappers. It plays [Juno Linear](../juno/) until a decision at or after tick 600 with both a visible trap signature and evidence of a secondary gun. It then commits to one of eleven [Briar options](../briar/index.js), including keeping the pilot. Steering and aim still respond to each new frame.

## Training

The pilot used three evolving Auto Trappers, six camera and layout settings, two starts per cell and both seats. Of 72 seat assignments, 44 reached the late decision. Each eligible assignment replays the same prefix and branches into eleven choices. In 30 groups, at least one choice changed the terminal result. This cost 512 games and 521,405 ticks. The [portable packet](vesperpilot-fit.json) retains the 40 camera features and eleven terminal returns for each decision. The collection verifier checks shared history before extraction.

Each of 48 trees estimates how the ten alternative actions change signed return and loss probability relative to Juno Linear. Random splits group both seats of a layout together. One part chooses tree structure and the other estimates leaf values with shrinkage toward the parent. The roles swap for a second tree. At deployment the policy can penalize losses or disagreement, reject actions that exceed the estimated loss budget, and keep the pilot if estimated improvement is too small. These estimates come from just 44 decisions.

## First results

Two additional evolving opponents were excluded from training, along with twelve variants derived from them. The first comparison uses six conditions, including shared frame loss and one-sided delay. The variant comparison uses three. All games have a 1,500-tick limit. Score gives draws half credit.

| Strategy | Two opponents, 72 games | Twelve variants, 144 games |
| --- | ---: | ---: |
| Juno Linear | 60 / 12 / 0 · 91.67% | 118 / 23 / 3 · 89.93% |
| Camera rule | 66 / 6 / 0 · 95.83% | 126 / 14 / 4 · 92.36% |
| Vesper forest | 61 / 8 / 3 · 90.28% | 125 / 11 / 8 · 90.63% |

The Camera rule closes when the largest observed gap so far is two to five ticks. In the [variant test](other.json) it gained 2.43 points over Juno Linear with a paired-start 95% interval of 1.04 to 3.82. It incurred one additional loss. The learned policy's gain was 0.69 points with an interval of −2.08 to 3.47. On [another 72 games](fixed.json) the health and timing rule called Risk scored 63 wins, nine draws and zero losses. This small screen favors further testing of the rules. The forest has yet to establish an advantage.

The [timing test](cost.json) covers 7,124 delivered frames from sixteen shared streams with five timed passes. Five streams reached a commitment. Median process CPU time per frame was 140.33 µs for Linear, 143.58 µs for Camera and 153.42 µs for Vesper. This measures inference on a fixed tape of observations, including frames before the late decision.

## Reproduce

### Vesper Core

The [second forest](vespercore-policy.json) increases the number of starts per cell to eight and uses sixteen timing and layout settings. It trains on the same three evolving opponents and excludes the same two. Of 768 seat assignments, 454 reached a decision. In 255 decisions the chosen option could change the result. The 5,308 physical games include 314 single runs with no decision and 454 groups of eleven. The [training archive](vespercore-fit.json) has the features and all paired returns.

In the [first retest](corecheck.json), each pilot played 96 fresh games across six conditions against the two withheld opponents. Core won 81, drew 12 and lost three for 90.63%. Linear scored 66 / 27 / 3 for 82.81%. The paired-start gain was 7.81 points with a 95% interval from 3.65 to 11.46. Late scored 85 / 5 / 6 for 91.15%. The sample is too small to determine which of those two approaches is stronger. The original forest played different starts.

Play [Vesper Core](http://127.0.0.1:8090/play/vespercore/) as Auto Trapper with the same bot handicap as the original forest.

The [larger comparison](compare.json) used twelve variants derived from the two withheld opponents, six settings and four starts in both seats per cell. Each arm played 576 games. Core improved on the pilot forest. The fixed timing rule retained a small lead over Core. A cautious policy gave up wins in exchange for fewer losses.

| Policy | Wins | Draws | Losses | Score | Change from Linear with paired 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Linear | 466 | 104 | 6 | 89.93% | Reference |
| Pilot forest | 497 | 59 | 20 | 91.41% | +1.48 points [0.00, 2.86] |
| Core | 506 | 62 | 8 | 93.23% | +3.30 [1.82, 4.77] |
| Cautious Core | 476 | 95 | 5 | 90.89% | +0.95 [0.26, 1.74] |
| Camera | 514 | 53 | 9 | 93.84% | +3.91 [2.86, 4.86] |
| Juno Late | 509 | 37 | 30 | 91.58% | +1.65 [−0.09, 3.30] |

```sh
node season7/vesper/fit.js verify vespercore
node season7/vesper/fit.js runtime vespercore
node season7/vesper/recipe.js report corecheck compare
node season6/play.js 2008791001 AutoTrapper near 0 60 VesperCore
```

Use `S4_MAX_WORKERS=1 node season7/vesper/data.js run vespercore` to collect a fresh copy of the four shards. Then run `node season7/vesper/fit.js export vespercore` and `S4_MAX_WORKERS=1 node season7/vesper/recipe.js run corecheck`.

### Original pilot

From `rikhil/`, reconstruct the forest from the published examples and verify its runtime export.

```sh
node season7/vesper/fit.js verify vesperpilot
node season7/vesper/fit.js runtime vesperpilot
node season7/vesper/recipe.js report first fixed other
node season6/play.js 2008791000 AutoTrapper near 0 60 VesperCamera
node --test --test-concurrency=1 test/vesper.test.js
```

To collect fresh games in a clean working directory, use the following sequence. The raw logs stay in the ignored runs directory. The archived model, features, counts and outcomes must reproduce. Wall times can differ.

```sh
S4_MAX_WORKERS=1 node season7/vesper/data.js run vesperpilot
node season7/vesper/fit.js export vesperpilot
S4_MAX_WORKERS=1 node season7/vesper/recipe.js run first fixed other
node season7/vesper/recipe.js cost
```

Run `npm run arena` to play [Vesper](http://127.0.0.1:8090/play/vesper/) or [Vesper Camera](http://127.0.0.1:8090/play/vespercamera/) as Auto Trapper. Both rooms give only the bot alternate frames and a two-tick delay.
