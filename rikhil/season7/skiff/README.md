# Skiff

Skiff adds a learned movement choice to the [Variable pilot](../sirocco/extension.js) against Factory. It keeps the pilot's aim. The controller waits for visual evidence of a Factory and an escort. For each delivered frame it associates small visible circles with recent tracks, estimates velocity and compares nine movement paths under drag. The model sees projected exposure, prior commands, its own build and up to 16 tokens describing units or approaching circles. Its two attention heads, residual path and GRU come from [Gust](../gust/README.md). The first decision is possible at tick 28. Later decisions are at least 32 ticks apart.

The opening comparison used 4,400 games to test ten steering rules and the unchanged pilot. A separate 40-game recording checks parity against the ordinary simulator. The first training collection covered 384 starting seats, four own builds and four Factory pilots. It produced 1,916 games, 11,155 decisions and 189 starting groups with a useful outcome contrast. Two independent initializations per estimator shared the first three epochs. Every greedy decision matched in 288 PyTorch to JavaScript checks.

| Score with half credit for a draw | Development | Transfer |
| --- | ---: | ---: |
| Unmodified pilot | 66.93% | 92.38% |
| Fixed Press | 68.75% | 91.50% |
| Fixed Dash | 69.27% | 92.25% |
| Fixed Chase | 69.27% | 91.13% |
| Monte Carlo | 65.36% | 91.00% |
| Double Q | 66.15% | 92.13% |
| Double Q without fallback margin | 64.58% | 88.75% |

Each of eight arms played 192 development and 400 transfer games. Transfer changed our speed level to five, all five camera settings and all ten rival controllers. The two columns measure different tasks. Double Q changed commands in 36 and 87 games. Its paired gains relative to each pilot were −0.78 points [−2.60, +0.78] and −0.25 [−1.50, +1.00]. The larger fallback margin of 0.12 made no changes. Removing the margin cost 3.63 points on transfer [−6.50, −0.88]. Keep the existing policy for play.

On 1,856 shared frames, the median CPU time across five passes was 34.50 microseconds per frame for the pilot and 44.66 for Double Q. These timings exclude physics.

## Reproduce

From `rikhil/` with the [project setup](../../README.md#setup), the archived models and comparisons require only Node.

```sh
node season7/skiff/data.js audit skiff
node season7/skiff/study.js report skiff dev transfer
node --test --test-concurrency=1 test/skiff.test.js
```

For new training use a disposable checkout with NumPy and CPU PyTorch. A fresh run produces new manifest hashes including timing information. Export only after validating those same raw shards.

```sh
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node season7/skiff/recipe.js run smoke first second
node season7/skiff/data.js run skiff
python3 -B season7/gust/fit.py skiff --count 2
node season7/skiff/data.js export skiff both 2
node season7/skiff/study.js run skiff dev transfer
node season7/skiff/cost.js
```

The larger `skiffscale` recipe spans 16 shards with eight rivals, four builds and 14 settings. It schedules up to 89,600 games. A group with no actionable frame needs only its unmodified pilot game.
