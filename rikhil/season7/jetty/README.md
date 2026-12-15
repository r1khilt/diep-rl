# Jetty

[Playable controller](../../models/jetty.json) · [Results](../../dashboard/jetty.json) · [Game records](outcomes.json) · [Schedule and policy fingerprints](lock.json)

Jetty is a deterministic level-45 Spread Shot bot. It uses the same legal build as Squall. No neural network runs in the bot. Its fallback includes Squall’s fixed choice of tactic 21 from earlier V-trace experiments. The new behavior is hand-coded, with parameters selected by simulation.

## What changed

The [spacing rule](mirror.js) runs when the camera shows a Spread Shot opponent and the timing estimator has enough consecutive observations. It uses [Adapt](../adapt/README.md) to recognize the release pattern and [Breakwater](../breakwater/README.md) to estimate the danger of eight moves and coasting. It increases its preferred distance when several routes look dangerous, the gap is closing quickly or the bot just took damage. After damage it retains extra caution for 30 ticks. When the opponent faces more pressure and Jetty has a clear route, Jetty can move closer. If timing or recognition fails, Squall remains in control. The bot gets no opponent ID, seed, seat, hidden health or network settings.

We tried eight sets of spacing and movement rules against Squall, Beacon, Current and Flow. The [development archive](selection.json) includes the two reference bots and eight candidates on 24 games each at a 1,050-tick cap. Three candidates advanced. They and Beacon then played 56 games each at the full 1,500-tick cap. On each block the first ranking criterion was score, with final health difference breaking ties. Shield finished 22–9–25 and won selection at 61.61%. These 464 games chose a rule and are excluded from the comparison below.

Separate [Factory](factory/README.md) and [Streamliner](stream/README.md) searches used 1,368 and 740 games. We left both changes disabled after testing them on fresh starts. The Factory variant fell behind Squall, and the small Streamliner improvement remained uncertain.

## Evaluation

**Jetty improved on Squall in direct games and against the clean specialists. Its advantage over Beacon remains unproven.** The 3,264 games used the [frozen evaluation schedule](evaluate.js). All records below are wins, losses and draws in that order.

| Direct opponent | Jetty W–L–D | Jetty score | 95% interval |
| --- | ---: | ---: | ---: |
| Squall | 90–27–75 | 66.41% | 61.72–71.09% |
| Beacon | 73–60–59 | 53.39% | 47.66–58.85% |

| Field | Games per entrant | Jetty | Squall | Beacon |
| --- | ---: | ---: | ---: | ---: |
| Gauntlet panel 1 | 384 | 56.77% | 51.30% | 58.59% |
| Clean subset | 192 | 50.78% | 39.84% | 54.43% |
| Delay subset | 192 | 62.76% | 62.76% | 62.76% |
| Cross-check | 384 | 70.05% | 70.05% | 70.05% |
| Six additional opponents | 192 | 82.29% | 79.43% | 84.64% |

Jetty gained 5.47 percentage points on Squall across the Gauntlet, with a paired 95% interval of +2.47 to +8.20. The difference against Beacon was −1.82 points, with an interval of −4.56 to +1.04. Against the six additional opponents, the gain over Squall was +2.86 points [−0.52, +6.25]. Beacon retained the highest measured score on both fields.

The clean specialists accounted for the entire Gauntlet improvement over Squall. Jetty scored 44.79% against Breakwater, 57.29% against Current and 65.63% against Flow. It still struggled with Veer (17–31–0) and Stream (5–42–1). The three entrants produced identical ordered outcomes on the delay subset and cross-check.

The [Gauntlet](../gauntlet/README.md) uses the same specialist roster with panel 1’s new starts. Each entrant played both seats on 24 starts per specialist and repeated the exact layouts with the opposite timing. The cross-check reuses those starts. The separate six opponents were absent from this search, though prior projects used them. Each appeared on eight starts in both seats per timing condition, clean and short jitter. Direct matches used 24 starts per opponent and layout, both seats, across standard, open, offset and large shape-filled arenas. All direct matches had clean controls.

Each result awards one point for a win and half for a draw. Timeouts after 1,500 ticks remain draws. The paired 95% intervals resample whole starts 4,000 times within matchup and layout, keeping seats and shared comparisons together. Intervals measure variation across starts with these fixed policies. These simulator results cannot establish a live win rate.

## Use and verify

From `rikhil/` after simulator setup, run a single duel, open the local arena and select Jetty, or inspect the [dashboard comparison](http://127.0.0.1:8765/gauntlet.html#jetty). The arena and dashboard commands run local servers in separate terminals.

```sh
npm run play -- 1902700000 Squall standard 1 60 Jetty
npm run arena
npm run dashboard
```

Verify the saved policy and scores with the following commands.

```sh
node --test test/jetty.test.js
node season7/jetty/report.js
```

Reproduce the selection and 3,264 evaluation games using Node 26.5. Scratch output goes under `runs/s7/`. The evaluation checks the saved policy against its registration. The last step compares the new games to the published records including their exact tick counts.

```sh
node season7/jetty/search.js
node season7/jetty/evaluate.js controls
node season7/jetty/evaluate.js candidate
node season7/jetty/report.js replay
```

The selection records store result, game length and both final health values. The evaluation stores result and game length, ordered by [the schedule](evaluate.js). Result 1 is a win for the named entrant, 0 is a draw and −1 a loss. All figures use the original entrant’s perspective after seat reversal. Evaluation seeds begin at 1,902,500,000 for the outside six, 1,902,600,000 for the direct matches and 1,904,000,000 for Gauntlet panel 1. That panel has now been used.
