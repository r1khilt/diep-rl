# Factory pursuit

Echo is a hand-built response to Veer and Balanced Quay. It keeps Jetty's Spread Shot build and receives only the public arena width and delivered camera frames. Jetty and Squall serve as controls on the same starts.

## Controller

The [camera tracker](index.js) pairs nearby objects across successive frames after correcting for camera translation. It requires the first friendly center shot to appear on time and disables the response after any gap in the delivered ticks. A square enemy and one round minion can start pursuit. When the square is offscreen, a slow minion that persists across three observations and a small enemy pellet can also trigger pursuit. The response requires a visible minion to continue. The ordinary pilot keeps observing every frame.

The movement planner compares eight directions and coasting. It projects visible objects up to 18 ticks ahead. A projected collision with a friendly round discounts the threat of an incoming pellet. Echo gives these risks relatively low weight and drives toward the Factory. Other trials favored distancing, circling or returning the square to view.

On a predicted Spread Shot release, [the aim planner](forecast.js) simulates how a visible Factory might evade the rounds already approaching it. Every two simulated ticks the model weighs eight steering directions against incoming fire, wall pressure, camera range, preferred spacing and orbit. Echo aims 80% of the way from a linear motion forecast to that simulated position and adds a small oscillating offset. The model assumes a particular Factory movement speed. Different steering policies, altered physics, unseen objects and future decisions can invalidate its forecast. A separate [interception experiment](aim.js) aimed at individual incoming pellets.

## Primary results

The [development panels](results.json) used 3,456 games including a 720-game selection round. In the initial movement screen, prolonged retreat won one of 24 games and circling won one. Aggressive pursuit with modest avoidance won 19. These tiny screens informed later choices. Echo won the final selection with 84 wins in 120 games against Jetty's 74.

The next 1,728 games used 48 new starts each in open, standard and arena layouts, both seats and two opponents. Jetty and Squall produced the same result in every paired game. Entries below give wins, losses and draws. Intervals are paired score differences in percentage points from 4,000 resamples of starts within layouts, keeping both seats and opponents together. A win scores one point and a draw scores half.

| Opponent | Jetty or Squall | Echo | Change and 95% interval |
| --- | ---: | ---: | ---: |
| Veer | 189–99–0 | 200–88–0 | +3.82 [−2.43, +10.07] |
| Balanced Quay | 166–122–0 | 196–91–1 | +10.59 [+4.34, +16.84] |
| Both | 355–221–0 | 396–179–1 | +7.20 [+2.78, +11.55] |

The score rose from 61.63% to 68.84% across these two related Factory variants. The largest gain came on open starts, with 120 wins in 192 games against Jetty's 99. Both opponents were known during development. The separate [transfer check](transfer.json) used 16 more starts on each layout and exposed a regression against older Factory pilots. Echo went 81–15 against Formation and 80–16 against Citadel. Jetty went 90–6 and 92–4, respectively. Across both, Echo lost 10.94 points [−16.67, −5.73]. This motivated a separate response to early flanking.

## Testing a selective response

[Camera diagnostics](observe.js) tracked 96 openings. Across the first 20 frames, the average maximum distance of a visible minion off the line to a visible Factory was 58 pixels against Veer and 72 against Quay, compared with 22 against Formation and 20 against Citadel. Frames without both objects supplied no evidence.

The [480-game screen](flank-screen.json) tried three rules for enabling Echo only after an early wide flank or fast lateral minion movement. Fast and Wide scored best. In the [576-game check](flank-check.json), Jetty won 144 of 192 games, Fast won 140 and Wide won 142. Fast matched Jetty's 83 wins against the older pair but won four fewer against Veer and Quay. Wide won two more against Veer and Quay and four fewer against the older pair. Neither rule resolved the tradeoff. Echo remains a specialist for the harder pair.

## Reproduction

The scored panels contain 6,624 offline games. This excludes the camera diagnostics, test openings and exploratory traces. Each outcome list iterates over maps, opponents, starts and seats. The seed advances by 100 per map. Positive one is a win, zero is a draw and negative one is a loss for the entrant. All games have a 1,500-tick cap except the 850-tick initial movement screen. All runs use the primary simulator with no artificial delay.

From `rikhil/`, check the stored panels and camera controls with the following commands.

```sh
node --test season7/riptide/factory/gate.test.js
node season7/riptide/factory/report.js
node season7/riptide/factory/transfer.js
node season7/riptide/factory/flank.js screen
node season7/riptide/factory/flank.js check
```

To replay the experiments from the published settings and compare the local outcomes with the archive, use these commands.

```sh
for stage in first drive aim sight predict refine smooth select check
do
  node season7/riptide/factory/screen.js "$stage"
done
node season7/riptide/factory/report.js verify
node season7/riptide/factory/transfer.js run
node season7/riptide/factory/observe.js
node season7/riptide/factory/flank.js screen run
node season7/riptide/factory/flank.js check run
```
