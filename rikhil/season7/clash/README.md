# Challengers league

[Beacon](../../models/beacon.json) scored **89.24%** on the 4,000-game
challenger schedule. It won 3,440 games outright (86.00%), lost 301
and drew 259. Eight Spread Shot opponents accounted for all 559 changes
in outcomes relative to Tidal. Among the 428 games that Tidal drew,
Beacon won 195, drew 172 and lost 61. The score gain was 2.31 percentage
points with a paired 95% interval of +1.44 to +3.23. The loss rate fell
0.20 points, with an interval of −1.13 to +0.75, so the evidence for fewer
losses is weaker. See the [experimental controls](../beacon/README.md).

[Tidal](../../models/tidal.json) led the first 13-player development panel. Its
4,000 games included 3,263 wins, 309 losses and 428 draws, for **86.93%**
with half credit for draws. It won 81.58% outright. [See the dashboard](../../dashboard/series7.html)
for the full ranking, filters and replays.

All entrants use the same 20 opponents, 20 starts per mode, both seats
and 1,500 ticks maximum. Each new layout is reused against every rival.
There are 100 independent start IDs and five modes. We resample the
starts within each mode, keeping the seats and opponents together.
Paired intervals condition on the frozen controllers and this roster.

| Player | Wins | Losses | Draws | Score | Equal classes | Spread Shot W–L–D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Beacon | 3,440 | 301 | 259 | 89.24% | 94.95% | 1,170–238–192 |
| Tidal | 3,263 | 309 | 428 | 86.93% | 94.23% | 993–246–361 |
| Ribbon | 3,227 | 345 | 428 | 86.03% | 93.48% | 993–246–361 |
| Apex | 3,176 | 325 | 499 | 85.64% | 93.83% | 905–262–433 |
| Helm | 3,139 | 361 | 500 | 84.73% | 93.07% | 905–262–433 |
| Harbor | 2,800 | 278 | 922 | 81.53% | 92.55% | 529–215–856 |
| Summit | 2,763 | 314 | 923 | 80.61% | 91.79% | 529–215–856 |
| Duelist | 2,874 | 623 | 503 | 78.14% | 86.23% | 849–317–434 |
| Shadow | 2,776 | 569 | 655 | 77.59% | 86.06% | 751–263–586 |
| Kestrel | 2,554 | 521 | 925 | 75.41% | 85.38% | 529–215–856 |

The [record](../../dashboard/s7-clash.json) also includes six opponents
trained in other searches. These are the last three Flock checkpoints,
two Striker selections and a learned Auto Trapper response, retained as
[standalone weights](selected.json). The original 52,000 outcomes stay in the extended record.
The main score gives every rival equal weight. Eight use Spread Shot,
and several behave alike against some rivals. In particular, Gale and
Sail can use the same Skimmer behavior against these shooters. The second
score first averages inside a class and then across all eight classes.
The raw W–L–D counts stay the same.

## Which changes helped

| Change | Paired score difference in percentage points | 95% interval |
| --- | ---: | ---: |
| Kestrel to [Summit](../summit/README.md) | +5.20 | +4.44 to +5.95 |
| Summit to [Helm](../ripple/README.md) | +4.11 | +3.38 to +4.84 |
| Helm to [Ribbon](../swell/README.md) | +1.30 | +0.69 to +1.85 |
| Ribbon to Tidal with [Harbor Strict](../harbor/README.md) | +0.90 | +0.55 to +1.25 |

Adding Harbor to Ribbon changed outcomes only against Factory in this
league. Tidal scored 55.25% against Helm, its hardest matchup.
Cover came next at 59.00%. The original six clips include a loss to
Cover and a draw with Maple. For each clip the capture script reruns the
median-length match with the requested outcome and verifies the ticks,
result and final health against the stored match.

These pilots build on a tactic found with V-trace, with hand-coded
tracking, motion and recognition. The surviving V-trace choice is a
constant tactic. Tidal does not run a neural network to choose its
actions every frame. Generalization to new opponents, arbitrary network
delay and the public game remains an open question.

Apex combines the original Harbor and Helm. Its gain over Harbor comes
from the Spread Shot matchups. Beacon combines Squall, Snap and SafeStill.
Neither combination fits a new neural model. The development leaderboard
shares both opponents and starts across releases, so it guides selection.
The reserved verification is a different experiment.

## Platform check

The original challengers ran in Linux x64 VMs, while Ribbon and Tidal
ran on Apple Silicon. Across the four modes without dropped frames,
seven Helm and Ribbon games had different final health. All were draws
at 1,500 ticks. [Replaying those seven locally](platform.json) produced
identical trajectories for the two controllers at five-tick resolution
and matched the saved local health exactly. Cross-platform numerical
differences can accumulate over a long duel. Treat these comparisons as
paired by schedule and allow for environment differences.

## Reproduce from rikhil/

```sh
node season7/clash/recipe.js
node season7/clash/tidal.js
node season7/clash/follow.js
for id in kestrel summit duelist shadow helm ribbon tidal candidates apex beacon
do
  S4_MAX_WORKERS=5 node season7/cross.js clash-$id runs/s7/clash-$id-in.json 632000000 20 1500
done
node season7/clash/report.js
node season7/clash/platform.js
npm run duel -- 632000000 Helm standard 0 60 Tidal
```

On a single architecture the platform diagnostic can find no discrepancies.
Retain the original cross-platform audit if you regenerate the panel locally.
