# Can one player compensate for delayed controls?

In these simulations only the candidate loses frames or receives delayed controls. The opposing player always sees every tick with no added delay. The handicap follows the candidate when seats swap. Both players use the same seeded layout in every paired comparison. These tests measure the extra handicap used by the local arena. Network traffic, rendering, human reaction time and the public game were not measured.

[Compare the 48 fixed classes](http://127.0.0.1:8765/studies.html?study=orionfixed) or the [48 evolving pilots](http://127.0.0.1:8765/studies.html?study=orionlead). Each score below uses two starts per opponent with both seats. One win scores one point and a 60-second draw scores half.

| Roster and candidate | Every frame | Half rate and 200 ms | Half rate and 320 ms | Wins / losses / draws | Overall |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed · Lumen | 96.35% | 81.77% | 23.70% | 384 / 185 / 7 | 67.27% |
| Fixed · Shield | 96.35% | 81.77% | 75.00% | 483 / 87 / 6 | 84.38% |
| Fixed · Vega | 96.35% | 83.33% | 75.00% | 486 / 84 / 6 | 84.90% |
| Fixed · Vega Wide | 96.88% | 88.54% | 82.29% | 509 / 57 / 10 | 89.24% |
| Evolving · Lumen | 97.66% | 58.59% | 10.94% | 307 / 241 / 28 | 55.73% |
| Evolving · Shield | 97.66% | 58.59% | 42.71% | 367 / 179 / 30 | 66.32% |
| Evolving · Vega | 97.66% | 60.68% | 42.71% | 373 / 177 / 26 | 67.01% |
| Evolving · Vega Wide | 95.83% | 67.45% | 52.34% | 386 / 134 / 56 | 71.88% |

Vega Wide gained 4.86 points over Shield against fixed classes and 5.56 against the training league. Paired 95% intervals resampling starts within opponent and condition were [3.21, 6.60] and [3.82, 7.29]. Resampling whole opponents instead gave [2.34, 7.47] and [2.69, 8.59]. These descriptive intervals do not account for trying multiple designs. Shield led Vega Wide in the full-rate evolving condition, so timing matters to the choice.

[Vega](../vega/index.js) uses the Kepler motion networks at odd and even inferred offsets. Vega Wide also changes the timing gate and uses Strand's more durable speed-two build. Its score cannot isolate the learned forecast. The camera supplies the evidence for the offset, with no condition ID in the observation. Median CPU time per frame on a separate [fixed recording](../vega/cost.json) was 108.48 µs for Shield, 121.04 µs for Vega and 104.56 µs for Vega Strand. Vega Wide was absent from that timing run.

The [frame-loss comparison](http://127.0.0.1:8765/studies.html?study=oriondropped) evaluates [Lyra](../lyra/README.md) on eight opponents. Avoid combining those scores with this table. They cover different rivals and delivery conditions.

## Reproduce

From `rikhil/`, run the following on Node 26.5. The report command checks the stored hashes and all terminal outcomes. Use `run` in place of `report` to resimulate in a clean checkout with no prior local runs.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/orion/recipe.js report first fixed lead dropped
node --input-type=module -e "import {report} from './season7/orion/recipe.js';report('fixed','Shield');report('lead','Shield')"
node season7/vega/recipe.js report first choice speed peers
node season7/pulsar/recipe.js report early cover other harder
node --test --test-concurrency=1 test/orion.test.js test/orion-link.test.js test/vega.test.js test/pulsar.test.js
npm run duel -- 1792601004 Hunter arenaEight 0 60 VegaWide
```

The included single-process runner can also resume a partially completed experiment. For example, `node season7/polar/local.js orion lead 0.8` uses 80% of one CPU on average. Then `node season7/orion/recipe.js save lead` validates the result and writes the archive.
