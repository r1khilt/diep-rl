# Two-stage steering for Spread Shot mirrors

The [planner](index.js) compares holding a movement key with turning left
or right after six ticks. It also considers coasting. Each route includes
drag and extends 23 ticks ahead. The controller sends the first direction
and replans from the next camera frame. [Adapt](../../adapt/index.js)
requires a visible Spread Shot fan and enough observations of the release
pattern. A missing camera tick disables the override. The planner keeps
the aim and buttons chosen by the underlying pilot.

For each visible threat, the planner charges a route once for its worst
projected encounter. It reserves some risk even when friendly shots may
absorb the threat. A direction with only one safe way out gets a penalty.
Opponent movement probabilities come from the same visible-shot forecast.
Some variants move with the opponent's likely escape, others move against
it. Curl also uses two past commands to smooth velocity estimates and
account for movement already queued. No enemy health, opponent label,
seed, seat or hidden state enters the controller.

## Selection

All games used the original Squall build with clean controls in both
seats. The Jetty and Beacon opponents stayed fixed. Each block used
different starts. Layouts cycle through center, offset, open and large
shape-filled arenas. The [archive](results.json) contains the exact
settings and outcomes.

| Block | Purpose | Games | Tick limit |
|---|---|---:|---:|
| 0 | Seven movement variants and three controls | 240 | 1,100 |
| 1 | Wider margins and penalties for risky turns | 120 | 1,250 |
| 2 | Direction matching and health-sensitive spacing | 192 | 1,500 |
| 3 | Five variants, including queued-command estimates | 160 | 1,500 |
| 4 | Curl against Haze on the same opponent starts | 128 | 1,500 |
| 5 | Selected movement and control on fresh starts | 256 | 1,500 |

Blocks 0–2 informed the next settings by inspection. The last two
selection rounds ranked candidates by points, then points against Jetty,
then average final health difference. Wins give one point and draws half
a point. Curl led block 3 with 12 wins, four losses and 16 draws. On
block 4 it finished 17–16–31 (50.78%), narrowly ahead of Haze at
21–22–21 (49.22%). These 840 development games are excluded from
the comparison below.

## Fresh comparison

Curl scored **9.77 percentage points above the Adapt control** on
the same 64 starts in both seats, with a paired 95% interval of
+1.56 to +17.58 points. Curl lost 26 fewer games, drew 27 more and
won one fewer. Its score against Jetty alone remains compatible with
an even matchup.

| Rival | Adapt W–L–D | Curl W–L–D | Curl points | 95% interval |
|---|---|---|---:|---:|
| Jetty | 18–24–22 | 16–13–35 | 52.34% | 46.09–57.81% |
| Beacon | 23–26–15 | 24–11–29 | 60.16% | 52.34–67.97% |
| Combined | 41–50–37 | 40–24–64 | 56.25% | 51.17–61.33% |

Both entrants used Squall with Adapt's timing correction and the original
aim planner. Only Curl changed steering. The [report](report.js) uses
4,000 bootstrap samples of whole starts within each rival and layout,
keeping both seats together. The comparison covers new starting
positions against two familiar opponents in the simulator. Performance
against different strategies or with other aim changes remains open.

## Reproduction

The first two commands check the planner and stored results from
`rikhil/`. The last two replay all 1,096 games after simulator setup
and check the archive against those games.

```sh
node --test season7/riptide/move/move.test.js
node season7/riptide/move/report.js
S4_MAX_WORKERS=3 node season7/riptide/move/search.js replay
node season7/riptide/move/report.js verify
```

The [schedule](search.js) starts at 1,902,900,000 plus 1,000 times
the block number. Jetty starts use offsets from zero and Beacon starts
use offsets from 500. Each start runs with the entrant in seats zero and
one, in that order. Each outcome stores the result (1 win, −1 loss,
0 draw), duration in ticks, entrant health and opponent health at the end.
