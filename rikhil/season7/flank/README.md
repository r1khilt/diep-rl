# Flank

[Flank](local.json) is a Streamliner counter to [Squall](../../models/squall.json) in the sibling simulator's native camera duel. It scored **58.85%** in 192 new matches. In the primary simulator at full rate it scored **28.52%**. These results depend on camera timing and environment. They do not establish live-game performance.

## What changed

The previous [challenger league](../clash/README.md) was dominated by Spread Shot. Even the best non-Spread entrant against Tidal in the [full-rate subset](../undertow/clash.json), Formation, won only 14 of its 160 games. We looked for a different way to pressure Spread Shot. Streamliner has tightly spaced releases and a wider view than Spread Shot. The pilot tries to keep a vertical separation, strafe across incoming paths and sustain a stream of aimed shots when its opponent is near the edge of its camera.

The fixed build is 1/7/7/7/7/2/2/0 in server order. The trained movement uses [Wild](../wild/index.js) with 750 units of desired distance, a vertical target of 860 and a lateral reversal every 32 ticks. Those are competing steering terms. The pilot cannot literally keep the opponent in view at 860 vertical units. A normal Spread Shot can see another level-45 body up to about 574 vertical units from center, compared with about 670 for Streamliner. Losing contact causes the pilot to approach its last observation.

The [controller](index.js) reconstructs velocity from rounded positions. It adds a short, smoothed acceleration correction to the predicted lead and compensates for its own travel. The estimated delay is two ticks while consecutive samples arrive and four after a gap. This is an approximation. The agent never receives the actual transport settings, opponent identity, hidden health, rival keyboard input, seed or arena initialization. It uses the public arena size and its own camera.

## Selection

1. The [Wild survey](scout.json) used 12 classes and three presets per class on three Tidal starts in both seats. Necromancer used a layout with shapes available. The others used standard starts. Each match lasted at most 790 ticks. In these 216 games, the best Streamliner row went 3–2–1 and the best Auto Gunner row 2–1–3. Penta Shot drew all 18 games. Fighter, Battleship and Necromancer each lost all 18. The survey's damage field is mean damage received from enemy attacks.
2. A [144-game check](start.json) varied range and speed for both finalists on six new starts. The [specialist screen](probe.json) tried 40 profiles in 160 games capped at 630 ticks, ranking points plus 0.33 times the terminal health fraction difference and a 0.05 weight on signed unused time. A knockout always ends the duel. Remaining health never changes a tournament result.
3. The top six faced Squall in a [72-game native screen](native.json). Streamliner led at 6–6–0. The best Auto Gunner went 2–9–1. We continued with Streamliner.
4. [Evolution](pilot.json) started from the first 18 Streamliner proposals in the specialist ranking. Each generation had four distinct starts and 18 entries in both seats with a 900-tick cap. The top four survived. The other proposals mutated one of the top five, including possible changes to movement speed, body damage and maximum health. Six generations played 864 games. The [recheck](select.json) compared eight distinct leaders on 16 fresh starts with the full 1,500-tick cap. Candidate p4-7 won 24, lost seven and drew one. Candidate p5-11 won 24 and lost eight. These 256 games selected Flank and the faster Swift control.

## Fresh native matches

The [confirmation](verify.json) used 96 new starts and both seats against Squall with a maximum of 1,500 ticks. The [existing native adapter](../fairness/round.js) isolates initialization randomness per seat, retains the usual camera flags, checks the builds and queues, and confirms that starts are paired. Both camera policies act every second tick with two ticks of input delay. No scripted rival or alternate-button input is used.

| Streamliner | Wins | Losses | Draws | Score | 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flank | 111 | 77 | 4 | 58.85% | 52.86–65.10% |
| Swift | 99 | 92 | 1 | 51.82% | 44.79–59.11% |
| [Wild with Flank's saved settings](wild.json) | 117 | 70 | 5 | 62.24% | 55.47–68.75% |

The score gives draws half a point. Intervals resample whole starts 4,000 times, keeping both seats together. Flank went 58–36–2 and 53–41–2 in the two seats. Relative to Swift, Flank gained 7.03 points [−1.30, 15.10]. Relative to tuned Wild, it lost 3.39 points [−9.90, 3.13]. The comparisons support including both variants as threats. They give no evidence that the new aiming logic is superior. Wild uses the same build and supplied parameters, with Wild's original defaults for omitted settings.

## Transfer and opponents

In the [primary full-rate check](primary.json), each of Squall, Tempest and Tidal faced Flank on the same 32 starts per layout in both seats. All three produced identical terminal health, length and result on all 128 games. That gives one set of results, replicated across the policies. Standard starts were 15–47–2 for Flank (25.00%). Shape-rich starts were 16–39–9 (32.03%). Across the two layouts the score was 28.52% [21.48, 35.55].

The separate [native roster](mixed.json) used 20 further starts, both seats per opponent and a 1,500-tick cap. Flank scored 63.75% [53.44, 72.97] under equal player weights. Tidal, Tempest, Squall and Kestrel gave exactly the same ordered outcomes and total duration. Counting this result once reduces the score to 61.50% across five outcome profiles. The starting native drone behavior remains enabled and can affect drone matchups.

| Rival | Flank wins | Losses | Draws | Score |
| --- | ---: | ---: | ---: | ---: |
| Tidal, Tempest, Squall or Kestrel, each | 26 | 12 | 2 | 67.50% |
| Maple | 31 | 8 | 1 | 78.75% |
| Orbit | 32 | 4 | 4 | 85.00% |
| Quay | 2 | 38 | 0 | 5.00% |
| Gale | 23 | 6 | 11 | 71.25% |

## Timing and visibility

The [timing check](timing.json) repeated the same 64 primary starts in both seats. The two controllers received the same transport settings. Each interval compares a row to full rate, resampling starts separately within each layout. A skipped decision sends no command. The normal ordered input queue remains in effect.

| Decision interval | Input delay | Standard score | Shape-rich score | Total W–L–D | Difference vs full rate, points |
| --- | ---: | ---: | ---: | ---: | ---: |
| One tick | 0 | 25.00% | 32.03% | 31–86–11 | 0 |
| One tick | 2 | 13.28% | 31.25% | 19–90–19 | −6.25 [−14.84, 2.34] |
| Two ticks | 0 | 82.03% | 88.28% | 107–17–4 | +56.64 [47.27, 66.02] |
| Two ticks | 2 | 28.13% | 49.22% | 49–78–1 | +10.16 [1.56, 19.14] |

Spacing decisions two ticks apart with zero added delay was especially difficult for Squall. Adding two ticks of delay changed the result substantially. Both agents adapt to camera gaps. The comparison cannot identify which adaptation caused the change. Primary shape-rich starts with both settings approximate the native decision cadence and arena distribution. They still use a different simulator and different starts.

[Visibility observations](vision.json) come from eight additional starts in each environment, both seats. In native games Flank saw Squall alone on 1,150 of 6,021 decision pairs. The two players saw each other on 1,532 pairs. Squall alone saw Flank on none. On standard primary starts the equivalent counts were 3,043 of 10,733, 4,445 and zero. On shape-rich primary starts they were 3,404 of 14,012, 1,994 and zero. Frames in one game are correlated. The one-way view occurs even where Flank loses.

A [native comparison](compare.json) gave each of 11 versions the same 16 new starts in both seats against Squall. The original Flank won 19 games. Disabling vertical movement preferences gave 15 wins, removing the lateral strafe gave 18, and using Wild aim with matched steering settings gave 18. An explicit [distance controller](band.js) targeting a narrow region of one-way visibility at 640 vertical units won 21. Every paired 95% interval on this panel includes zero. None of these experiments changed the frozen model.

## Factory camera correction

Against Quay, the [first set of adjustments](box.json) lost all 168 native games. The 12 policies each lasted the same total number of ticks. The Factory detector had never switched on.

The [camera audit](audit.json) found a red square of radius **27** in both simulators. Wild and the original Flank use [the shared classifier](../guidance.js), which expects a square radius of 26 at Streamliner zoom. The actual level-45 square radius derives from a base size of 32.5 × √2 in [TankBody](../../diepcustom/src/Entity/Tank/TankBody.ts). The approximation of 0.9 times a round body's radius falls one pixel short at this zoom. The old pilot treated a visible Factory as a projectile and lost the target.

The [local correction](factory.js) accepts the calculated red square and presents a normalized copy to the existing pilot. It never changes the received frame. With this gate fixed, [13 variants](measured.json) played 260 games. The simplest correction with a fresh pilot on the first confirmed sighting went 15–5 against Quay. The original went 0–20.

[Direct](direct.json) keeps the existing pilot's history. Its only change to the [frozen model](local.json) is the calibrated, continuous square response. A [separate native check](repair.json) used 32 fresh starts, both seats and three related Factory opponents. The entries show wins, losses and draws.

| Rival | Original Flank | Reset on first square | Direct |
| --- | ---: | ---: | ---: |
| Quay | 0–64–0 | 41–23–0 | 41–23–0 |
| Formation | 0–64–0 | 35–29–0 | 37–27–0 |
| Citadel | 0–64–0 | 25–35–4 | 25–34–5 |
| All | 0–192–0 | 101–87–4 | 103–84–5 |

Direct gained 54.95 points over original Flank [47.14, 63.02]. Its 1.30-point lead over Reset was inconclusive [−2.34, 6.25]. The full-roster score interval includes 50%. Citadel remains difficult.

The [primary transfer check](transfer.json) used ten more starts per layout and both seats. At full rate, Flank lost 40 of 40 against Quay. Direct won seven, lost 28 and drew five for an increase of 23.75 points [10.00, 38.75]. It still lost most games. Against Squall both policies went 9–26–5, with identical final health and duration on all 40 paired games. The adjustment is specific to the square opponent.

The records in this directory cover 4,956 games and diagnostic runs across all stages, including short screens and repeated controls. They are not 4,956 independent tests.

## Reproduction

Run from `rikhil/` after [setup](../../README.md#setup). Native stages require the adjacent sibling simulator source and compile it in memory. The commands below regenerate the records in order. They do not update the main dashboard or any model outside this directory. Elapsed time can vary. The native runner checks both equipped builds and starting coordinates, and uses at most three workers.

```sh
export S4_MAX_WORKERS=3
node season7/flank/scout.js > season7/flank/scout.json
node season7/flank/start.js > season7/flank/start.json
node season7/flank/probe.js > season7/flank/probe.json
node season7/flank/native.js > season7/flank/native.json
node season7/flank/train.js pilot
cp runs/s7/flank-pilot.json season7/flank/pilot.json
node season7/flank/select.js > season7/flank/select.json
node season7/flank/lock.js > season7/flank/local.json
node season7/flank/lock.js wild > season7/flank/wild.json
node season7/flank/verify.js > season7/flank/verify.json
node season7/flank/primary.js > season7/flank/primary.json
node season7/flank/mixed.js > season7/flank/mixed.json
node season7/flank/timing.js > season7/flank/timing.json
node season7/flank/compare.js > season7/flank/compare.json
node season7/flank/vision.js > season7/flank/vision.json
node season7/flank/box.js > season7/flank/box.json
node season7/flank/audit.js > season7/flank/audit.json
node season7/flank/box.js measured > season7/flank/measured.json
node season7/flank/repair.js model > season7/flank/direct.json
node season7/flank/repair.js > season7/flank/repair.json
node season7/flank/transfer.js > season7/flank/transfer.json
node --test --test-concurrency=1 test/flank.test.js
```

Native outcome arrays iterate over opponents, starts and seats in that order. Primary arrays iterate over layouts, then starts and seats. All paths use seed IDs between 1,030,000,000 and 1,039,999,999. The timing comparison deliberately reuses the primary starts. Survey, development and diagnostics include shared starts across entrants and are separate from each confirmation.

The optional `node season7/flank/train.js large` schedule proposes 20 rounds of 32 entrants on ten new starts each in both seats, capped at 1,200 ticks. It uses a separate seed block and saves to `runs/s7/flank-large.json`. The 12,800 proposed games are excluded from the reported results.
