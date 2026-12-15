# Combining the Factory and Trapper responses

Caldera keeps one level-45 Spread Shot build for the entire duel. The pilot receives only the ordinary camera and map size. The [Eddyline](../eddyline/) opening and [Briar](../briar/) decision policy run on top of [Juno Linear](../juno/). The pilot keeps processing frames when a specialist changes its command. Each specialist has its own test for visible evidence.

| Playable policy | In the local arena | Controller |
| --- | --- | --- |
| [Eddyline](http://127.0.0.1:8090/play/eddyline/) | Factory | Zenith with the learned Factory opening |
| [Eddyline Juno](http://127.0.0.1:8090/play/eddylinejuno/) | Factory | The same opening over Juno |
| [Caldera](http://127.0.0.1:8090/play/caldera/) | Factory with a handicap on the bot | Juno Linear, the Factory opening and the [Vesper Camera](../vesper/) rule |
| [Caldera Rank](http://127.0.0.1:8090/play/calderarank/) | Auto Trapper | Juno Linear, the Factory opening and three recurrent ranking networks |
| [Caldera Memory](http://127.0.0.1:8090/play/calderamemory/) | Auto Trapper | Same pilot and opening with a recurrent ensemble that omits entity attention |
| [Caldera Mirror](http://127.0.0.1:8090/play/calderamirror/) | An identical Spread Shot build | Caldera Rank |

## First matched games

Each row gives wins, draws and losses on the same starts, with both seats played. A draw earns half credit. The intervals resample starts and keep both seats paired. The opponents come from training archives and specialist development. These are simulator results.

| Opponents | Juno | Challenger | Change in score with a 95% paired interval |
| --- | ---: | ---: | ---: |
| [Corona and School](first.json) | 51 / 1 / 44 | Eddyline Juno 59 / 0 / 37 | +7.81 points [−1.04, 16.15] |
| [Five evolving Factory pilots](other.json) | 54 / 0 / 26 | Eddyline Juno 58 / 0 / 22 | +5.00 [1.25, 8.75] |
| [Five evolving Auto Trappers](traps.json) | 83 / 6 / 1 | Caldera Rank 89 / 1 / 0 | +3.89 [1.67, 6.11] |

On both Factory schedules, Juno Linear reproduced Juno's terminal states exactly, and Caldera did the same for Eddyline Juno. Against the five Auto Trappers, the memory-only variant finished 88 / 1 / 1. That one-game gap gives little evidence to favor one encoder. Resampling entire opponents instead of starts gives a Caldera Rank improvement interval of 0.00 to 6.67 points. The comparison needs broader confirmation.

## Larger Factory test

The [seven-opponent comparison](counter.json) played six fresh starts per opponent and condition, both seats, on five settings including delay on the candidate alone. Juno scored 268 / 1 / 151. Both Eddyline Juno and Caldera Rank scored 273 / 0 / 147. A gain of 1.07 points with a paired interval of −1.90 to 3.93 is inconclusive. On the [48 stock classes](gate.json), Juno Linear scored 359 / 16 / 9 and Caldera Rank 359 / 15 / 10. Neither comparison establishes a stronger generalist.

## Larger Auto Trapper test

The [independent rematch](confirm.json) used seven settings and eight new starts in both seats against each of the five evolving opponents. Each pilot played 560 games.

| Controller | Wins | Draws | Losses | Score | Change from Juno with 95% paired interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Press | 464 | 91 | 5 | 90.98% | −0.54 [−1.52, 0.45] |
| Juno | 470 | 85 | 5 | 91.52% | Reference |
| Caldera | 507 | 46 | 7 | 94.64% | +3.13 [2.05, 4.29] |
| Caldera Rank | 504 | 35 | 21 | 93.13% | +1.61 [−0.45, 3.57] |
| Caldera Memory | 514 | 32 | 14 | 94.64% | +3.13 [1.61, 4.64] |

The Camera rule in Caldera tied the memory ensemble while taking half as many losses. Memory had seven extra wins. Rank's lead on the first 90 cases did not hold.

## Reproduction

Run from `rikhil/`. The [Eddyline recipe](../eddyline/recipe.sh) and [Briar training instructions](../briar/README.md) regenerate the specialists. These commands use their published weights.

```sh
node --test --test-concurrency=1 test/eddyline.test.js test/caldera.test.js
node season7/caldera/recipe.js report first other traps gate counter confirm
node season6/play.js 2029420500 Corona arena 0 60 EddylineJuno
node season6/play.js 2029420501 AutoTrapper near 1 60 CalderaRank
npm run arena
```

To regenerate these studies in a clean checkout use `S4_MAX_WORKERS=1 node season7/caldera/recipe.js run first other traps gate counter confirm`. Larger comparisons use separate starts.
