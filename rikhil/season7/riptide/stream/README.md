# Dash against Streamliner

Dash changes Squall's response to a sustained stream of small rounds during irregular delivery. It sees the same camera observations and arena size as Squall. The class guess, target location and timing estimates all come from those frames. The full build stays fixed for each game.

## Why the original detector missed

A radius-10 round can grow through 11, 12, 13, 15 and 16 pixels as it fades. Treating every other size as a different class switched off pursuit almost immediately. Dash tolerates those sizes. A center round of radius 14, a large round or a noncircular enemy shape cancels intervention. The detector still needs three observations of a dense stream, irregular timing, at least three gaps and enough observed friendly releases. Partial views of other classes can still be ambiguous.

The controller adapts Drift's planning method. The delay model weights neighboring releases around 7.8 ticks. It adjusts that estimate using the gap between delivered frames, with a smaller estimate when a camera jump suggests it caught up. The steering model separately projects six ticks of prior inputs before comparing eight new directions and coasting. The controller can continue tracking an opponent beyond the viewport by estimating the stream's source. These estimates are tuned for burst loss and jitter.

## Evaluation

Each pair used both seats, the same starts and a 1,500-tick limit. Wild and Flank share the Streamliner build and movement settings and use different aim controllers. All primary games used the offset arena and combined delay, jitter and burst loss. A win scores one and a draw scores half.

An initial timing probe and a failed recognition check motivated the changes above. Four subsequent screens compared delay settings, pursuit, steering and combinations of those choices. Dash scored 38 wins, 8 losses and 2 draws in the two screens where it appeared. Its movement settings combine a narrow eight-pixel margin with a high penalty for predicted collisions. The selection screens share opponents with the repeat below.

### Repeat on 48 fresh starts

| Player | Wild W–L–D | Flank W–L–D | Total W–L–D | Score |
| --- | --- | --- | --- | --- |
| Squall | 19–77–0 | 14–81–1 | 33–158–1 | 17.45% |
| Squall with Dash | 64–24–8 | 62–31–3 | 126–55–11 | 68.49% |

Dash gained 51.04 percentage points. The paired 95% bootstrap interval was +44.53 to +57.29 points, resampling each start with both seats and both opponents together. This comparison measures the entire specialist on Squall. It cannot isolate which change mattered most or establish the scores of the complete Riptide bot.

The seven other Gauntlet opponents provided a small control on the same arena and delay profile. All 42 paired games matched on result, duration and both terminal health values. Against Direct, a third Streamliner controller, Dash went 14–7–3 against Squall's 4–20–0 on 12 new starts. The paired gain was 47.92 points with a 95% interval from +20.83 to +70.83 points.

## Reproduction

From `rikhil/`, run `node --test season7/riptide/stream/stream.test.js` for the camera and timing checks. Run `node season7/riptide/stream/report.js commands` to print the seven simulator commands for the four development screens, independent repeat and two controls. Run those commands and then `node season7/riptide/stream/report.js` to compare the regenerated logs with the compact records in `results.json`.

Each score record contains wins, losses and draws. Each change gives the score difference from Squall followed by the lower and upper bounds of its paired interval, in fractions. The changed count includes differences in duration and terminal health.
