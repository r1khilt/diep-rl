# Riptide

[Play in the arena](http://127.0.0.1:8094/) · [Panel 2](http://127.0.0.1:8765/gauntlet.html#riptide) · [Policy](../../models/riptide.json) · [Scores](../../dashboard/riptide.json) · [Game records](outcomes.json)

**Riptide scored 71.22% against the Gauntlet specialists, up from Jetty’s 62.89% on the same starts.** It won 20 more times and lost 44 fewer games. The paired gain was 8.33 percentage points with a 95% interval of +4.17 to +12.63. The gain over Beacon was 7.16 points [+3.39, +11.07].

We defined the tenfold goal as taking at most one tenth as many losses as Jetty while increasing the score. Jetty went 203–104–77, so Riptide needed 10 losses or fewer. Riptide went 223–60–101, **42.31% fewer losses**. It missed that goal. Its loss rate fell from 27.08% to 15.63%, a drop of 11.46 percentage points [7.03, 15.63]. The interval describes the absolute change in loss rate.

## Head to head

| Opponent | Riptide wins | Losses | Draws | Riptide score | 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Jetty | 69 | 46 | 141 | 54.49% | 50.59–58.40% |
| Beacon | 104 | 59 | 93 | 58.79% | 53.91–63.48% |

Against Jetty, Riptide won 60% of the 115 decisive games. More than half of all 256 games were draws, so the score including draws is a better guide to the size of the advantage.

## Where it improved

Most of the gain came under delay. Stream went from Jetty’s toughest opponent at 7 wins and 41 losses to a 32–12–4 result for Riptide. Snow went from 20–10–18 to 23–4–21. The clean score stayed close to Jetty’s. Riptide gained against Flow and Current, lost ground to Breakwater and scored 32–15–1 against Veer compared with Jetty’s 34–14–0. Records always give wins, losses and draws from the entrant’s perspective.

| Field | Games per bot | Riptide | Jetty | Beacon |
| --- | ---: | ---: | ---: | ---: |
| Gauntlet panel 2 | 384 | 71.22% | 62.89% | 64.06% |
| Clean subset | 192 | 61.46% | 61.20% | 63.54% |
| Delay subset | 192 | 80.99% | 64.58% | 64.58% |
| Opposite timing | 384 | 74.22% | 74.22% | 74.22% |
| Outside eight | 256 | 66.21% | 62.70% | 63.28% |

Against the outside eight, Riptide gained 3.52 points [+0.39, +6.84] over Jetty. The gain of 2.93 points [−0.78, +6.84] over Beacon is uncertain. Formation was tied at 29–3–0 apiece in this small comparison. See the larger [Factory check](factory/README.md) for the regression against older Factory pilots.

## How it plays

The deterministic level-45 Spread Shot uses the same 33 stat points as Jetty and Squall. The controller receives only its delivered camera and the public map size. Squall continues to process observations while the new rules are active. Its fallback includes fixed tactic 21 from earlier V-trace experiments. Riptide runs no neural network. The rules are hand-coded and their settings were chosen by simulation.

* **Spread Shot** — After observing the opposing fan and confirming the timing of its own releases, [Guard](aim.js) estimates nine possible enemy movements. It scores likely contacts, checks obstruction by visible shots and averages seven neighboring bearings to account for angular scatter. [Haze](move/README.md) looks 23 ticks ahead. It compares 27 paths, including a left or right turn after an initial movement, and replans each frame.
* **Streamliner** — [Dash](stream/README.md) recognizes a stream of small shots even as they fade. With irregular frames it estimates how long an aim command will take to arrive and separately predicts the effect of movement already queued.
* **Factory** — [Echo](factory/README.md) projects how a Factory might evade incoming pressure and adjusts its pursuit. We selected the version that improved on the harder Veer and Quay pair. It regressed against Formation and Citadel in development. Two attempts to switch based on early movement failed to resolve that tradeoff.
* **Overlord** — A [Lee](../lee/index.js) setting for irregular delivery extends the predicted delay to 7.8 ticks and changes how it tracks approaching drones. We left the original Skimmer settings untouched.

## How we chose the settings

[Core selection](selection.json) covers 2,208 games. Six aim rules and two controls played 24 games each. Two finalists and Beacon then played 56 each. Guard led at 24–15–17. Seven passive stat allocations played 40 games each. A further 432 games tested combinations and tradeoffs. Moving one point from body damage to regeneration helped in some mirrors but reduced the score against Veer, Gale and Snow from 67.71% to 57.29%. We kept the original build.

In the [combined test](pair.js), four controllers using Guard played 80 games each against Jetty and Beacon. Haze led at 28–11–41, scoring 60.63%. The original steering scored 59.38%. That small gap is a selection result. [Separate movement trials](move/README.md) favored Curl when using the old aim. The [delay trials](pressure.js) used 408 games each for Gale and Snow. The Snow setting went 39–4–37 against Squall’s 30–28–22 on the second block. Both Gale finalists fell behind the original controller.

The separate steering, Factory and Streamliner studies archived 1,096, 6,624 and 1,756 games. Together with the core search this gives **11,684 development games**. These include selection, controls and repeats for individual components. They are separate from the complete bot’s evaluation.

## Evaluation design

The [registration](lock.json) covers the policy settings and [schedule](evaluate.js). The controller code was released at [cf46b07](https://github.com/r1khilt/diep-rl/commit/cf46b07059ef5cc6249e0eb8eda1f798f912b81d). Each entrant faced all eight [Gauntlet](../gauntlet/README.md) specialists on panel 2 beginning at seed 1,904,010,000. Each specialist got 24 starts and both seats. The cross-check repeats those exact starts with the opposite timing. All three bots produced identical results and game lengths on the cross-check.

Each bot also faced Intercept, Flip, Cover, Duelist, Formation, Sail, Maple and Snare on eight starts per opponent and timing profile, both seats, beginning at 1,902,950,000. Both clean and combined delay with jitter and burst loss were used. The direct games against Jetty and Beacon began at 1,902,960,000. They used 32 starts per opponent per map, both seats, with clean controls on standard, open, offset and large shape-filled layouts. The three entrants played 3,584 games in total.

A win earns one point and a draw earns half. Simultaneous eliminations and timeouts after 1,500 ticks count as draws. We resample whole starts 4,000 times within each opponent and condition, keeping both seats and matched entrants together. Intervals measure variation across starts. Several opponents, including Jetty and Beacon, informed development. These results describe the pinned offline simulator on new starts against familiar opponents. No human or live-server win rate has been measured.

## Follow-up against two newer opponents

After the primary result, we checked [Aurora](../north/README.md) and [Pincer](../pincer/README.md) on 512 further games. Neither opponent was used to choose Riptide’s settings. This [separate comparison](transfer.json) used eight starts per opponent, map and timing profile in both seats. It begins at seed 1,902,970,000 and uses the same four maps as the direct games. The profiles are clean and combined delay. Each bot played 256 games.

| Opponent | Jetty W–L–D | Riptide W–L–D | Riptide score | Paired gain and 95% interval in points |
| --- | ---: | ---: | ---: | ---: |
| Aurora | 29–75–24 | 43–58–27 | 44.14% | +12.11 [+7.42, +17.19] |
| Pincer | 94–34–0 | 99–29–0 | 77.34% | +3.91 [−2.34, +10.16] |
| Combined | 123–109–24 | 142–87–27 | 60.74% | +8.01 [+4.10, +12.11] |

The entire gain here came on clean controls. Against Aurora with clean controls, Riptide went 21–16–27, up from Jetty’s 7–33–24. With jitter and burst loss both went 22–42–0. Aurora still leads Riptide overall in those games. Aurora uses learned movement prediction alongside hand-coded logic, so this comparison cannot isolate the contribution of reinforcement learning.

## Play and reproduce

After [simulator setup](../../README.md#setup), run the commands from `rikhil/`. The duel command runs one game. The arena and dashboard servers run in separate terminals. Select Riptide in the arena menu.

```sh
npm run duel -- 1902999900 Jetty standard 0 60 Riptide
PORT=8094 npm run arena
npm run dashboard
```

These checks reconstruct the published results and run sample duels. The records store each result (1 for a win, 0 for a draw and −1 for a loss) and its duration in ticks in schedule order, from the named entrant’s perspective. Core development records also include final health.

```sh
node --test test/riptide.test.js
node season7/riptide/freeze.js
node season7/riptide/report.js
node season7/riptide/transfer.js
```

To replay the core development archive and full comparison with Node 26.5, run the following. The [steering](move/README.md), [Factory](factory/README.md) and [Streamliner](stream/README.md) experiments have separate reproduction instructions. Each replay writes local records to `runs/s7/`. The verification commands compare those records to the published archives.

```sh
node season7/riptide/screen.js
node season7/riptide/builds.js
node season7/riptide/combine.js
node season7/riptide/pressure.js
node season7/riptide/pair.js
node season7/riptide/freeze.js replay
node season7/riptide/evaluate.js controls
node season7/riptide/evaluate.js candidate
node season7/riptide/report.js replay
node season7/riptide/transfer.js run
node season7/riptide/transfer.js replay
```
