# Training a response to a mixed opponent

The [frozen mixture](../metagame/README.md) gives 5/22 probability to Juno, 4/22 to Parhelion and 13/22 to Corona. This is a target for training, independent of the new entrant. The fitted distribution underperformed on a fresh retest. Exploiting it is a test of opponent adaptation. A strong entrant must also perform on other rosters.

## Choosing a build

The [training screen](screen.json) plays every matchup in both seats on arena, alternate frames with delay, and burst loss. There are four starts per cell, 72 games per pilot and 576 games total. Equal sampling keeps the rarer opponents represented. The learner weights each opponent by its equilibrium probability when computing the expected score. A draw earns half a point.

| Fixed pilot | Juno | Parhelion | Corona | Mixture |
| --- | ---: | ---: | ---: | ---: |
| Slow, Juno Linear | 50.00% | 29.17% | 70.83% | 58.52% |
| Two, Juno Linear with two regeneration points | 54.17% | 33.33% | 70.83% | 60.23% |
| Four, Juno Linear with four regeneration points | 52.08% | 41.67% | 66.67% | 58.81% |
| Helios Five | 45.83% | 37.50% | 58.33% | 51.70% |
| Parhelion | 64.58% | 50.00% | 54.17% | 55.78% |
| Parhelion Minus | 68.75% | 41.67% | 54.17% | 55.21% |
| Parhelion Fast | 62.50% | 33.33% | 54.17% | 52.27% |
| Solid, Parhelion without regeneration | 56.25% | 66.67% | 62.50% | 61.84% |

This screen is too small to establish a ranking. All builds are chosen before spawn. All controllers see the public map size and the ordinary camera.

From `rikhil/`, run `node season7/mosaic/recipe.js report screen`. For a clean reproduction use `S4_MAX_WORKERS=1 node season7/mosaic/recipe.js run screen`. These commands read only the training matrix and its frozen policy.
