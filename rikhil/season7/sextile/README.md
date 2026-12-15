# Sextile

Sextile is a movement correction for Windrose. On 616 new games against the fixed Rocketeer, its score rose from **82.79% to 89.45%**. The paired 95% interval for the gain was +3.41 to +9.98 percentage points. The aim, firing commands and Spread Shot build are unchanged.

## Deployment

Use [local.json](local.json) as the sextile field on the Windrose policy. In the actor factory, remove that field and pass the remaining policy to the existing actor constructor.

```js
import {createSextile} from './season7/sextile/index.js'

if (weights.sextile) {
  const {sextile, ...base} = weights
  return createSextile(sextile, side, createAgent(base, side))
}
```

The wrapper observes only the rounded camera and public side length. It cannot use an opponent label, seat, seed, transport profile or server clock. Windrose keeps running on every frame. The verifier uses true health separately to score the game.

The [detector](lock.js) requires a hostile circle of radius 18 tracked across observations at a plausible speed and a radius-eight particle consistent with exhaust. A fading object can momentarily expand to radius 18. The tracker checks motion at a stable radius, and estimates velocity over the actual interval between delivered frames. A detection stays active for the duel. A recent sighting of the target body is required, and the wrapper leaves a non-firing command alone.

The winning [Sticky controller](robust.js) tests Windrose's movement against alternative directions. It forecasts projectile paths at 15 and 23 camera pixels per tick and projects body inertia while a previous command may still be active. After a gap in delivered ticks, it evaluates delays of three, five and seven ticks. Otherwise it assumes two. The score combines average and worst-case approach risk with penalties for abrupt turns, changing direction and wall pressure. It changes movement only when the estimated improvement clears a threshold.

## Evidence and limits

All matchups use both seats for every start. Each displayed score awards half a point for draws. Intervals use 4,000 bootstrap resamples of whole starts within each enemy and mode. Results measure the simulator only.

The [fixed panel](fixed.json) uses 22 starts per mode across 14 camera, layout and physics settings. The [second panel](general.json) uses eight different starts per mode for the same Rocketeer, four new mutations and an independent opening policy. Only the latter five count toward the fresh-opponent result. The four targeted conditions are jitter, loss, burst and uneven. Other modes can also have delay. The [specificity check](side.json) uses the 47 other classes on center, jitter, sampled and burst, one start per cell.

## How selection worked

* A 480-game scout found Rocketeer more troublesome than Auto 5 under burst and jitter. Windrose won 15/24 and 16/24 in those two Rocketeer cells. The first size-only screen gave a reactive dodge 41 wins in 48 games versus 35 for Windrose. Direct aim correction usually hurt.
* The stricter detector led to 62 wins in 72 games versus 56 on the next schedule. That advantage reversed in the robustness screen. Sticky won 95 of 96 there versus Windrose's 89. In a 120-game local development check against the fixed and one changed Rocketeer, Sticky tied Lateral at 90.83% versus Windrose's 85.83%. The gain interval included zero.
* Fifteen searches each ran ten generations of 16 candidates, two rivals, four targeted modes, two starts per cell and both seats. Each generation rotated the second Rocketeer pilot. The [local search](search-0.json) and two remote archives ([1–7](first.json), [8–14](second.json)) total 76,800 games. A policy receives six points for a first-place finish, five for second and so on through sixth. Each search contributes one high-scoring distinct policy.
* The [shortlist](select.json) compared 21 entrants, including Windrose and five movement controls, on 144 games each. The [confirmation](confirm.json) compared three leaders and Windrose on 384 games each. Selection fitness uses 90% mean game score and 10% worst-mode score plus 0.1 times the average final health difference divided by 180. Sticky won 136/144 and then 357/384. Windrose scored 129.5/144 and 347/384. All those results guided selection. The checkpoint was frozen before the three evidence panels.

## Results

These are matched comparisons. Each panel row shows games per actor. The two disrupted subsets are contained within the rows above them.

| Rocketeer opponents | Games | Sextile W/D/L | Windrose W/D/L | Sextile | Windrose | Gain in points, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fixed, 14 modes | 616 | 549/4/63 | 509/2/105 | 89.45% | 82.79% | +6.66 [3.41, 9.98] |
| Fixed, four disrupted modes | 176 | 166/0/10 | 138/0/38 | 94.32% | 78.41% | +15.91 [8.52, 23.30] |
| Five new pilots, 14 modes | 1,120 | 1,015/12/93 | 980/10/130 | 91.16% | 87.95% | +3.21 [1.38, 5.04] |
| Five new pilots, four disrupted modes | 320 | 294/0/26 | 272/1/47 | 91.88% | 85.16% | +6.72 [2.81, 10.78] |

The strongest gains came under delivery disruption. On fixed starts outside the four targeted modes, the gain was +2.95 points [−0.34, 6.36]. Fixed physics fell 5.68 points and far fell 2.27 points. Each such individual condition has only 22 paired starts. Among new pilots, three improved, one tied and one declined by 0.22 points. The mixed second panel, including the familiar opponent, gained 3.05 points [1.30, 4.76].

Across the 47 other classes, none of the 376 games changed any command. Outcome, duration and remaining health matched in every game. This is a bounded specificity check. Its single start per class and mode cannot estimate within-cell uncertainty. The degenerate bootstrap interval stored in the side packet only reflects that design.

## Runtime and accounting

The [timing run](cost.json) replayed the same 6,693 delivered frames to both controllers. It used the first pair of seats per fixed-panel condition, two warm-up passes and seven timed passes in alternating order. Median elapsed time per frame was 39.24 microseconds for Windrose and 44.44 for Sextile, a 5.21 microsecond increase. The measurement includes the actor calls and iteration overhead. It excludes controller setup, simulation and transport. Individual mode timings and all seven measurements are in the packet.

The [audit](audit.json) counts 91,016 games, 25,802,505 simulation ticks and 4,428 distinct paired starts. Local runs account for 19,336 games and 1,423.450 summed worker seconds. The 14 remote searches account for 71,680 games and 14,815.733 summed worker seconds. These times overlap across concurrent workers. They do not measure billed machine lifetime. Test games and timing replays of recorded starts are excluded.

## Reproduction

Run from `rikhil/` with the pinned simulator and a recent Node version supporting `import.meta.main`. To verify the published records without redoing training, run the following commands.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node --v8-pool-size=1 --single-threaded-gc --test test/sextile.test.js
node --v8-pool-size=1 --single-threaded-gc season7/sextile/replay.js
node --v8-pool-size=1 --single-threaded-gc season7/sextile/audit.js
```

The audit regenerates every candidate in the 150 generations, checks the rankings, seed ranges and outcome accounting, and confirms that all five new opponents differ from every development pilot. The tests independently compare the transport runner with Polar and replay the final controller on both seats.

For a complete fresh run, use the following recipe. The 15 searches are independent. The loop below runs them serially. The original run used separate workers for searches 1 through 14. Use `runs/s7/sextile-*.json` as the private working output. The search packets must be present before selection. Confirmation freezes the winning parameter object into `runs/s7/sextile-local.json`.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
sextile_stage() {
  node --v8-pool-size=1 --single-threaded-gc "season7/sextile/$1.js" "$2"
}
for stage in scout probe pace; do sextile_stage "$stage" || exit 1; done
for shard in 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14; do
  sextile_stage search "$shard" || exit 1
done
for stage in sensitivity negative pilot select verify cost; do
  sextile_stage "$stage" || exit 1
done
```

The published archives sit alongside the source files. The verification commands read those frozen copies. The simulation recipe writes to the private working directory and leaves the published evidence untouched. Timing is host-dependent.
