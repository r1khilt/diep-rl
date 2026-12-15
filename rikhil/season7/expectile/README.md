# Implicit Q-learning on three frozen datasets

Can an offline actor improve a strong pilot without comparing values for unobserved actions? We implemented [Implicit Q-Learning](https://arxiv.org/abs/2110.06169) for the existing recurrent tactical controllers. The three tasks cover delayed cameras (Gust), breaking stalemates (Trim) and Spread Shot mirrors (Knot). Each uses its original observations, complete recorded histories, reward shaping and matched starts. The tests count only the 9,264 new evaluation games. All 76,638 training games were already counted.

## Method

* Fit a state value to the 0.75 expectile of the smaller target critic's estimate for the recorded action. The two critics learn independently. The target restores the next potential before clipping and uses the terminal score on the last real step. Padding contributes no gradient.
* Freeze advantages. Fit a policy to the recorded decisions with weights capped at 100 and inverse temperature 8. Fit Clone to the same batches from identical initial weights with all weights equal to one. Each uses the 32-wide recurrent attention model with two independent training seeds. IQL uses the same number of raw games as Double Q and more optimizer work.
* At inference, IQL picks the largest average logit. Ratio subtracts the clone logits before picking an action. This experimental correction divides out an estimate of the behavior policy. It can magnify noise in rare actions. Limited adds a fallback margin of 0.1 on the ensemble's averaged signed logits. Neither variant needs a critic at play time.
* The verifier checks cohort digests, exact probe inputs, configuration, policy weights and PyTorch to JavaScript agreement. Replay tests cover both seats in the ordinary controller registry.

## First comparison

Score gives draws half credit. All actors in each column played identical starts. Different columns use different opponents and controls.

| Actor | Gust, 864 games each | Trim, 120 each | Knot, 216 each |
| --- | ---: | ---: | ---: |
| Pilot | 88.14% | 82.50% | 56.02% |
| Double Q | 88.60% | 83.33% | 55.79% |
| Clone | 88.14% | 82.50% | 56.02% |
| IQL | 88.14% | 82.08% | 56.02% |
| Ratio | 89.00% | 79.58% | 53.94% |
| Limited | 88.48% | 76.25% | 52.78% |

Clone left the pilot untouched in every game. IQL changed at least one command in only 12, 1 and 0 games respectively. On Gust the ratio policy changed 626 games, a gain of 0.41 points against Double Q with a paired 95% interval of [−1.22, +2.03]. The fixed Align correction scored 89.64%. On Trim, Limited lost 6.25 points [−11.67, −0.83] relative to the pilot. The comparison offers no reason to replace a pilot with these policies. The ratio approach needs a stronger test on delayed frames.

| Median CPU microseconds per delivered frame | Frames | Pilot | Double Q | IQL | Ratio |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gust | 2,823 | 42.82 | 49.29 | 46.76 | 48.35 |
| Trim | 5,738 | 58.36 | 66.60 | 66.17 | 67.82 |
| Knot | 5,827 | 193.59 | 207.38 | 201.64 | 204.69 |

The timings cover five passes over the same 16 streams per task on one machine, excluding physics. Each stream uses pilot trajectories to keep inputs fixed.

## Larger replications

The original networks played 55,536 additional games against changed pilots. Gust and Trim use six starts per opponent and setting with both seats. Knot uses five. Scores give half credit to draws. The intervals resample starts in pairs within each opponent and setting.

| Task | Games per actor | Pilot | Double Q | IQL | Ratio | IQL minus Double Q in points, 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Gust](http://127.0.0.1:8765/studies.html?study=iqlrepeattrain) | 3,456 | 81.13% | 85.94% | 82.36% | 85.69% | −3.57 [−4.47, −2.63] |
| [Trim](http://127.0.0.1:8765/studies.html?study=iqlrepeattrim) | 2,304 | 91.71% | 93.23% | 91.73% | 91.38% | −1.50 [−2.39, −0.61] |
| [Knot](http://127.0.0.1:8765/studies.html?study=iqlrepeatknot) | 1,680 | 60.21% | 61.25% | 60.21% | 58.87% | −1.04 [−1.96, −0.09] |

Double Q improved on the underlying pilot on all three tasks. On Gust, the fixed timing correction Align scored 86.86%. Subtracting the behavior clone closed most of the gap to Double Q on Gust, while on Trim it lost 1.84 points [−2.89, −0.83] against Double Q. The clone alone left every command unchanged. In the mirror experiment IQL itself left the pilot intact. Double Q changed commands in 764 games and avoided 23 losses overall.

Run `node season7/expectile/study.js report train repeat` to verify these records. Substitute `trim` or `knot` for `train` to change tasks. Replace `report` with `run` in a fresh checkout to replay the schedules.

## Replay

From `rikhil/`, inspect the archive and compare actors with Node.

```sh
for stage in train trim knot
do
  node season7/expectile/archive.js verify "$stage"
  node season7/expectile/study.js report "$stage" first
done
node --test --test-concurrency=1 test/expectile.test.js
```

For a matched refit in a fresh checkout, install CPU PyTorch and NumPy and generate the same raw collection once for both estimators. This small example uses Knot. Its manifest includes timing data so a fresh collection requires fresh exports. Repeat with the [Trim](../trim/README.md) or [Gust](../gust/README.md) training recipes to change tasks.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python3 -B season7/expectile/test_train.py
node season7/knot/data.js run knot
python3 -B season7/gust/fit.py knot --count 2
node season7/knot/data.js export knot both 2
python3 -B season7/expectile/train.py knot --count 2
node season7/expectile/archive.js export knot
node season7/expectile/study.js run knot first
node season7/expectile/cost.js knot
```
