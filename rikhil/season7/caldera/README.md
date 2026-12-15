# Combining the Factory and Trapper responses

Caldera keeps one level-45 Spread Shot build for the entire duel. The pilot receives only the ordinary camera and map size. The [Eddyline](../eddyline/) opening and [Briar](../briar/) decision policy run on top of [Juno Linear](../juno/). The pilot keeps processing frames when a specialist changes its command. Each specialist has its own test for visible evidence.

| Playable policy | In the local arena | Controller |
| --- | --- | --- |
| [Eddyline](http://127.0.0.1:8090/play/eddyline/) | Factory | Zenith with the learned Factory opening |
| [Eddyline Juno](http://127.0.0.1:8090/play/eddylinejuno/) | Factory | The same opening over Juno |
| [Caldera](http://127.0.0.1:8090/play/caldera/) | Factory with a handicap on the bot | Juno Linear, the Factory opening and the [Vesper Camera](../vesper/) rule |
| [Caldera Rank](http://127.0.0.1:8090/play/calderarank/) | Auto Trapper | Juno Linear, the Factory opening and three recurrent ranking networks |
| [Caldera Mirror](http://127.0.0.1:8090/play/calderamirror/) | An identical Spread Shot build | Caldera Rank |

## First matched games

Each row gives wins, draws and losses on the same starts, with both seats played. A draw earns half credit. The intervals resample starts and keep both seats paired. The opponents come from training archives and specialist development. These are simulator results.

| Opponents | Juno | Challenger | Change in score with a 95% paired interval |
| --- | ---: | ---: | ---: |
| [Corona and School](first.json) | 51 / 1 / 44 | Eddyline Juno 59 / 0 / 37 | +7.81 points [−1.04, 16.15] |
| [Five evolving Factory pilots](other.json) | 54 / 0 / 26 | Eddyline Juno 58 / 0 / 22 | +5.00 [1.25, 8.75] |
| [Five evolving Auto Trappers](traps.json) | 83 / 6 / 1 | Caldera Rank 89 / 1 / 0 | +3.89 [1.67, 6.11] |

On both Factory schedules, Juno Linear reproduced Juno's terminal states exactly, and Caldera did the same for Eddyline Juno. Against the five Auto Trappers, the memory-only variant finished 88 / 1 / 1. That one-game gap gives little evidence to favor one encoder. Resampling entire opponents instead of starts gives a Caldera Rank improvement interval of 0.00 to 6.67 points. The comparison needs broader confirmation.

## Reproduction

Run from `rikhil/`. The [Eddyline recipe](../eddyline/recipe.sh) and [Briar training instructions](../briar/README.md) regenerate the specialists. These commands use their published weights.

```sh
node --test --test-concurrency=1 test/eddyline.test.js test/caldera.test.js
node season7/caldera/recipe.js report first other traps
node season6/play.js 2029420500 Corona arena 0 60 EddylineJuno
node season6/play.js 2029420501 AutoTrapper near 1 60 CalderaRank
npm run arena
```

To regenerate the three studies in a clean checkout use `S4_MAX_WORKERS=1 node season7/caldera/recipe.js run first other traps`. Larger comparisons use separate starts.
