# Corvus

Corvus beat the December 13 Tempo checkpoint in **135 of 192 fresh games**, with two draws and 55 losses. On the same starts Juno won 95, drew one and lost 96. The gain was **21.1 percentage points** with a paired 95% interval of +11.7 to +30.7. These are simulator results.

## Why the old matchup slipped through

The [48 evolving pilots](league.json) cover nine classes. None plays Penta Shot. The old pilot Tempo uses Penta Shot and won 17 of 24 games in the initial check against Juno. That sample overstated the size of the problem. The larger comparison found a near tie overall and a clear Juno weakness on open maps.

| Map against Tempo | Juno W / D / L | Corvus W / D / L | Score change |
| --- | --- | --- | --- |
| Center | 39 / 0 / 25 | 47 / 1 / 16 | +13.3 points |
| Arena | 38 / 0 / 26 | 46 / 0 / 18 | +12.5 points |
| Open | 18 / 1 / 45 | 42 / 1 / 21 | +37.5 points |

On the [full set of paired games](tempo.json), 71 Juno losses became wins and 30 wins became losses. Corvus won 68 games from the first seat and 67 from the second.

## What changed

Corvus uses Juno's fixed level-45 Spread Shot build, 0/7/7/7/2/6/4/0 in server order. Juno continues to choose aim and firing on every delivered frame. The new steering rule recognizes the two widths of an inward Penta Shot volley using [Tack's detector](../tack/detect.js). It estimates lateral drift from successive camera positions, moves with the rival while closing toward a 120-pixel gap, and uses [Pulsar's trajectory estimates](../pulsar/path.js) to avoid incoming fire. It assumes a nominal rival projectile speed of five. It has no opponent ID, build lookup, seed or privileged game state. After a gap in delivered ticks it uses Juno's commands for the rest of the duel.

This is a hand-coded response on top of the frozen Juno policy. Development used Tempo starts in the 1902980000 block, including the first 24 games. We screened spacing, evasion, drift tracking and aim adjustments. The final four steering options won 49, 46, 47 and 48 of 60 development games respectively. We selected the first and froze it before the tests below.

## Wider checks

Each row uses disjoint starts, both seats per start, a 1,500-tick cap and equal weight per opponent and setting. Draws score half a point. Intervals resample starts 4,000 times within each opponent and setting, keeping both seats together. They describe this fixed set of opponents. Two starts per opponent in each 48-bot panel provide a limited check for regressions.

| Panel | Juno W / D / L | Corvus W / D / L | Change in points (95% interval) |
| --- | --- | --- | --- |
| [48 evolved pilots](league.json), arena | 185 / 6 / 1 | 185 / 6 / 1 | 0, identical games |
| [Eight new Penta Shot variants](variants.json), three maps | 134 / 1 / 9 | 135 / 0 / 9 | +0.3 (−4.5 to +5.2) |
| [Tempo, four additional settings](timing.json) | 43 / 1 / 20 | 51 / 0 / 13 | +11.7 (+2.3 to +21.1) |
| [Ten earlier Penta Shot pilots](legacy.json), three maps | 132 / 4 / 44 | 163 / 0 / 17 | +16.1 (+10.0 to +22.2) |
| [48 stock classes](classic.json), arena | 187 / 2 / 3 | 187 / 2 / 3 | 0, identical outcomes |

The stock comparison changed duration or final HP only in the four Penta Shot games. Against the new Penta Shot variants the difference was inconclusive. In the four extra Tempo settings the entire gain came from the large map with shapes. Results were tied under perturbed physics, alternate frames and jitter. Equal scores in these samples do not guarantee equal performance on other starts or in the live game.

## Reproduce

From `rikhil/`, with Node 26.5.0 and the pinned simulator installed, run the first command to read all six saved comparisons. The second command replays one of the wins that had been a Juno loss. Replace Corvus with Juno to compare the original.

```sh
node season7/corvus/recipe.js report tempo league variants timing legacy classic
npm run duel -- 2089980000 Tempo center 0 60 Corvus
node --test --test-concurrency=1 test/corvus-detect.test.js test/corvus.test.js
```

To regenerate the records, replace `report` with `play`. This overwrites the selected files. The six evaluations used one local simulation at a time for 1,928 games, 819,962 ticks and 248 seconds of elapsed evaluation time, excluding development and unit tests. Each result file includes a digest of the schedule, builds and policies. The tests verify both seats of a changed matchup and check that all other classes retained the same terminal records.

Run `npm run arena` and open [Corvus](http://127.0.0.1:8090/play/corvus/) to play Penta Shot against it locally. The existing Juno room and the default opponent are unchanged.
