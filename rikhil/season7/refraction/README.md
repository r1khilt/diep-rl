# Refraction

This experiment checks whether correcting a biased simulator forecast improves the Rapid 5 mirror against other Spread Shot pilots. A measurement can improve while the player loses more often. Keep the original predictor as the default.

## Camera check

The [camera probe](probe.js) follows 128 visible tracks across eight speed levels and two seats. It measures displacements over the first 16 ticks after acquisition. At speed five, the old chart missed by 14.75 pixels on average. Accounting for the equipped speed reduced the error to 7.79 pixels. Including the first-step velocity reduced it to 0.67 pixels. At every level the corrected chart stayed below one pixel of mean error. The 2,048 measurements come from short partial openings and are excluded from game counts.

The rule reads its own stat from the equipped build, which may differ from the original specialist's settings. For the rival it waits for three consistent tracks, a majority of votes and a visible Spread Shot pattern. It falls back to the old chart while evidence is missing.

## Two small development screens

Each screen uses 48 games per player against four opponents in three settings. A draw earns half credit. The two screens have separate seeds. They are too small for a release decision.

| Model | Original | Own only | Rival only | Both | Both without first-step correction |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Rapid 5](http://127.0.0.1:8765/studies.html?study=refractionfirst) | 50.00% | 44.79% | 42.71% | 46.88% | 48.96% |
| [Stout](http://127.0.0.1:8765/studies.html?study=refractionsecond) | 52.08% | 46.88% | 50.00% | 55.21% | 52.08% |

Reproduce from the project directory with the pinned simulator installed. The last command regenerates both panels in a fresh checkout. The larger scheduled comparisons use rapid, stout and gated in place of first and second.

```sh
node season7/refraction/probe.js
node season7/refraction/recipe.js report first second
node --test test/refraction.test.js
S4_MAX_WORKERS=1 node season7/refraction/recipe.js run first second
```
