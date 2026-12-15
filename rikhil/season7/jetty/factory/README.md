# Jetty Factory trial

**Keep Squall’s original Factory behavior.** On fresh starts, Turn scored 52.43% versus Squall’s 61.11%. The difference was −8.68 percentage points with a paired 95% interval of −17.36 to +0.69. Turn had won the small selection round by a single point in 60 games per entrant.

| Opponent | Squall W–L–D | Turn W–L–D |
| --- | ---: | ---: |
| Veer | 45–27–0 | 36–35–1 |
| Balanced Quay | 43–29–0 | 39–33–0 |
| Both | 88–56–0 | 75–68–1 |

Turn uses [Harbor’s](../../harbor/README.md) timing and camera checks. It requires a visible hostile square and round minion together, a friendly center shot on the second tick after the opening frame, and continuous delivery. Each activation reconsiders aim using a stronger preference for the body and redirects the chase toward the Factory’s projected position nine ticks ahead. The chase alternates sides every ten ticks. Seeing a square by itself leaves the base action intact.

The [search](screen.js) tested aim settings in 200 games, refined them in 288 more, varied pursuit in 352 and selected among three finalists in 240. Each stage used new seeds. The final 288 games covered 12 fresh starts in each of open, standard and arena layouts, both seats, both opponents and both entrants. Both Factory opponents were known during development. Intervals use 4,000 resamples of starts within layouts, retaining seats and opponents together. Draws earn half a point after 1,500 ticks or on a simultaneous knockout.

All [1,368 results](results.json) use entrant perspective. Arrays iterate over layout, opponent, start and seat. Seed IDs advance by 1,000 per layout and one per start. Run from `rikhil/`. The first two commands check the gate and archived results. The last two replay and verify the development panels.

```sh
node --test season7/jetty/factory/gate.test.js
node season7/jetty/factory/report.js
for step in screen refine motion select check; do node season7/jetty/factory/screen.js "$step"; done
node season7/jetty/factory/report.js verify
```
