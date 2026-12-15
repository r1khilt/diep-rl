# The Gauntlet

[Dashboard](../../dashboard/gauntlet.html) · [Results](../../dashboard/gauntlet.json) · [Opponents and settings](lock.json) · [Primary archive](duels.json) · [Follow-up controls](controls.json)

The Gauntlet tests whether a bot survives opponents playing in conditions that favor their particular strategies. We selected eight specialists from six classes to challenge Tidal. The three [adversarial league boards](../population/README.md) remain unchanged.

## Measured difficulty

A win earns one point, a draw half and a loss zero. The original field is the eight retained opponents from cycle 1’s evolving board, replayed on the same starts, layouts, controls and seat assignments as the specialists. Its scores here differ from the old leaderboard because the schedule has changed.

| Entrant | Original field | Specialists | Change, points | Paired 95% interval, points |
| --- | ---: | ---: | ---: | ---: |
| Tidal | 61.46% | 25.00% | −36.46 | −41.93 to −30.73 |
| Squall | 80.60% | 55.99% | −24.61 | −30.08 to −19.01 |
| Pulse | 49.22% | 24.87% | −24.35 | −29.95 to −18.62 |

Tidal scored **44.27% with clean controls**, down from 90.89% against the original pool. Breakwater beat it 29–13 with six draws on open maps. Under delay, Tidal scored 5.73%, down from 32.03%. Gale and Snow each beat it in all 48 games. Veer was the one specialist that Tidal outscored, with 26 wins and 22 losses.

Squall’s advantage over Tidal came entirely from the delay matchups. It scored 67.71% there, including 41 wins against Gale and 45 against Orbit. Stream still beat it 38–10. For Squall the increase in benchmark difficulty came mostly from the clean specialists. Its change under delay alone was −2.60 points, with an interval of −10.94 to +5.47. All three bots scored below 45% on the clean specialists. The recurrent Pulse and Tidal were close overall. Their paired difference was −0.13 points for Pulse, with a 95% interval of −3.39 to +3.13. This comparison cannot isolate the causal effect of reinforcement learning because the controllers differ in other ways too.

**The difficulty depends on the matchup.** We also played the same opponents in their opposite conditions, preserving starts, layouts and seats. Tidal scored 72.53% in that cross-check, above the old pool’s 61.59%. Keep the specialist and cross-check scores separate. This field intentionally concentrates weaknesses and shares some training opponents and controller code with the entrants. It is a public development benchmark. Use independent opponents for claims of generalization. No reserved final starts, blind draws or live servers are involved.

## How we chose the field

The [screen](screen.json) compared 12 existing policies across eight settings on 576 development games with a 1,200-tick cap. Each setting used three starts and both seats, shared across candidates. The points matrix counts the **opponent’s** points out of six. Outcomes are from Tidal’s perspective in setting, opponent, start and seat order. We used the screen alongside earlier experiments and the [800-game Factory search](counters/README.md) to choose a range of classes and conditions. Selection was by judgment. The small screen cannot establish a ranking. We retained all eight selected matchups for scoring.

| Opponent | Class | Specialty | Layout |
| --- | --- | --- | --- |
| [Breakwater](../breakwater/safe-still.json) | Spread Shot | Clean | Open |
| [Current](../current/local.json) | Spread Shot | Clean | Center |
| [Flow](../undertow/flow.json) | Spread Shot | Clean | Offset |
| [Veer](counters/veer.json) | Factory | Clean | Open |
| [Stream](../flank/wild.json) | Streamliner | Delay with jitter and burst loss | Offset |
| [Gale](../wild/gale.json) | Skimmer | Fixed delay | Large with shapes |
| [Orbit](../../models/orbit.json) | Annihilator | Fixed delay | Center |
| [Snow](../../models/snow.json) | Overlord | Delay with jitter and burst loss | Large with shapes |

Both players use legal level-45 builds and only their delivered camera observations. The clean condition has no added delay. Fixed delay adds two ticks to each direction. The combined profile also adds two ticks of jitter and targets 20% camera frame loss in four-frame bursts. Both seats have the same settings and independent loss streams. The simulator runs at 25 ticks per second with a 1,500-tick cap. Timeouts and simultaneous eliminations are draws. Health never breaks a tie.

## Audit and interpretation

The [registration](field.js) fixes the settings, roster order, seeds, controller fingerprints and timing profiles. The lock covers policy JSON and settings. Reproduce with the corresponding code revision and simulator. The outcome archives store pairs of result and duration in ticks. Results are 1, 0 or −1 from the entrant’s perspective. Each list runs in challenge order, clean then delay within each challenge, ascending start and then seats 0 and 1. The original pool uses opponent index (start index + challenge index) modulo eight in the registered order. Both seats of a start face the same opponent. Each original opponent appears three times per 24-start block before seat reversal. The dashboard’s baseline enemy field names the matched slot. The actual rival follows this rotation.

The primary archive holds 3,072 duels. It includes Tidal’s original-pool control and the three specialist runs. We added 1,536 original-pool games for Squall and Pulse as a follow-up after seeing the first results. Each field gives each entrant 384 specialty games and 384 cross-check games. The cross-check reuses the same 192 independent starts. Per-setting paired intervals use [4,000 bootstrap resamples](../stats.js) of starts within each matchup, keeping both seats and both fields together. The original opponents rotate with their starts, so their frequencies can vary in resamples. The intervals describe uncertainty across starts with these chosen specialists. They omit uncertainty from opponent selection and training.

## Score another bot

From `rikhil/` with the [simulator installed](../../README.md#setup), pass a saved camera policy and optional panel number. The command runs the candidate and Tidal on the identical schedule, prints scores and paired differences, and saves the record under `runs/s7/`. It leaves the published scores alone.

```sh
node season7/gauntlet/challenge.js models/squall.json
node season7/gauntlet/challenge.js models/squall.json 1
```

Panel 0 replays the published starts and checks Tidal’s outcomes and durations against the archive. Panels 1 through 600 provide disjoint start blocks for replications against the same specialists. Choose a panel before evaluating a candidate and report the panel ID. Repeating a panel repeats its starts. New starts alone do not test new opponents.

## Reproduce

Use Node 26.5 and the project simulator. The first three commands verify the archived results, run tests and serve the dashboard. Open [the local Gauntlet](http://127.0.0.1:8765/gauntlet.html).

```sh
node season7/gauntlet/report.js
node --test test/gauntlet.test.js
npm run dashboard
```

To simulate the development screen and both evaluation archives again, run the following. The default is two workers. The final command compares the new archives with the published outcomes, including duration. Factory search reproduction is documented [separately](counters/README.md).

```sh
node season7/gauntlet/screen.js
node season7/gauntlet/run.js
node season7/gauntlet/controls.js
node season7/gauntlet/report.js replay
```

Development screening starts at 1,900,000,000 and Factory search at 1,901,000,000. Evaluation starts at 1,903,000,000 plus 1,000 times the zero-based challenge index. Replication panel 1 starts at 1,904,000,000 and subsequent panels advance by 10,000.
