# Flip against alternate controllers

These [fresh paired panels](robustness.json) extend the original
[confirmation](README.md). Flip remained frozen throughout.
All games used a 1,500-tick cap. Each comparison held the starting
state, rival and seat fixed. Starts differ between rivals and between
conditions. Scores give draws half a point. Percentile intervals use
4,000 paired bootstrap draws of whole starts within each rival and
condition. No health tiebreaker was used.

## Other Breakwater policies

Five opponents played Tidal, SafeStill and Flip on eight starts per
condition in both seats, totaling 480 games. Safe and SafeStill are
the original finalists. Sweep uses a faster, wider lateral movement.
Shield adds direct interceptions and feeds their estimated protection
into steering. Local is the [short search winner](../breakwater/local.json)
using the parent steering and two ticks of future releases.

| Rival | Standard Tidal | Standard SafeStill and Flip, each | Altered Tidal | Altered SafeStill | Altered Flip |
| --- | --- | --- | --- | --- | --- |
| SafeStill | 6–10–0 | 8–8–0 | 9–1–6 | 8–8–0 | 14–1–1 |
| Safe | 4–9–3 | 7–9–0 | 9–6–1 | 10–6–0 | 14–2–0 |
| Sweep | 8–6–2 | 12–4–0 | 8–5–3 | 11–4–1 | 14–0–2 |
| Shield | 2–9–5 | 8–6–2 | 8–6–2 | 7–8–1 | 11–2–3 |
| Local | 3–8–5 | 2–8–6 | 4–6–6 | 7–2–7 | 7–1–8 |
| Total | 23–42–15 | 37–35–8 | 38–24–18 | 43–28–9 | 60–6–14 |

Flip and SafeStill produced the same result in all 80 standard games,
scoring 51.25% [43.13%, 59.38%]. On altered physics Flip scored
83.75% [76.88%, 90.63%], a gain of 24.38 points over SafeStill
[16.25, 33.13]. The combined score was 67.50%, up 19.06 points
over Tidal [11.56, 25.94]. The full-rate standard subset still has
difficult matchups. In particular, Local beat both Flip and Tidal on
these eight standard starts. Each individual matchup has only eight
independent starts and each policy shares parts of the same design.

## Streamliner

[Direct](../flank/direct.json) and [tuned Wild](../flank/wild.json)
are two Streamliner pilots. They faced Tidal and Flip on 12 fresh
starts per condition in both seats. All 192 paired observations
matched on result, duration, terminal health, damage and timeout.
The 384 simulations therefore give only one distinct outcome series
per opponent. The Spread Shot timing correction left these rivals to
the parent controller.

| Condition | Direct | Tuned Wild | Combined score | 95% interval |
| --- | --- | --- | ---: | --- |
| Standard | 15–9–0 | 21–3–0 | 75.00% | 64.58–85.42% |
| Perturbed physics | 16–7–1 | 11–13–0 | 57.29% | 41.67–72.92% |
| Jitter | 9–12–3 | 10–12–2 | 44.79% | 29.17–60.42% |
| Two-tick arrival | 14–10–0 | 10–14–0 | 50.00% | 35.42–64.58% |
| All | 54–38–4 | 52–42–2 | 56.77% | 49.74–63.54% |

Jitter remains a weakness for both controllers. Arrival includes
a shape-rich layout and input delay in addition to lower decision
frequency, so its result cannot isolate the effect of sampling rate.
These are primary simulator results. They do not measure live play
or the sibling simulator.

## Reproduction

From `rikhil/`, the first command validates the saved results and
reconstructs the paired intervals. The remaining commands regenerate
the games and update the saved archive. The validation checks disjoint
starts, sample counts, agreement under standard timing and paired
Streamliner results.

```sh
node season7/adapt/robustness.js
export S4_MAX_WORKERS=3
node season7/adapt/evaluate.js adapt-breakwater 1190060000 8 Tidal,Still,Flip standard,physics Still,Safe,Sweep,Shield,Local
node season7/adapt/evaluate.js adapt-stream 1190070000 12 Tidal,Flip standard,physics,lag,arrival Direct,Stream
node season7/adapt/robustness.js archive
```
