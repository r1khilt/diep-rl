# Switchback

Switchback chooses when to allow Turnstile movement around the frozen Sextant GRU. In the original Orrery ablation all 15 Turnstile wins-to-losses on Twin and Triplet occurred under delayed, sampled or burst delivery. The regular center, open and physics conditions had none. This motivated using delivery history as a feature. The ablation supplied no training rows.

## Integration

Load season7/switchback/local.json as the switchback field on models/sextantgru.json. Remove the field when constructing the underlying pilot, and leave the original turnstile field off. A dispatcher branch ahead of Sextant would be

```js
if (weights.switchback) {
  const {switchback, ...base} = weights
  return createSwitchback(switchback, side, createAgent(base, side))
}
```

Import createSwitchback from season7/switchback/index.js. No common files were modified. The branch calls the base pilot only once each camera tick. It feeds the same output to both timing options. No opponent identity, transport profile, hidden state of the simulator or match label enters the decision.

## Learning

At the first frame on which Turnstile proposes an override, record its inferred family and a category from the existing phase calibrator. Consecutive two-tick arrivals indicate sampling. Variable gaps indicate irregular delivery. Otherwise, use the fitted release offset to distinguish regular from shifted cadence. This cannot perfectly infer fixed latency. Missing or unsupported categories fall back to Sextant.

From each such shared prefix, replay the same start and seat through termination under three options. The actions are frozen Sextant, original Turnstile, or a 440-tick deferral of Turnstile from the original schedule. No branch is needed if the original would never override. A tabular policy maximizes total paired point advantage minus 0.25 per excess loss and a 0.35 times square root of cell count penalty for either alternative. Require at least 12 observations per cell. These penalties are regularization choices, not statistical bounds.

Training used the original two Wild policies and two mutations each, six starts per policy per condition across nine conditions, both seats. It ran 1,488 games (1,272,259 ticks). The fitted rule uses original timing for regular Twin and late timing for regular or sampled Triplet. It keeps Sextant otherwise. The model is frozen before verification.

## Reproduce

Run from rikhil/ on one local simulation thread. Output replaces the corresponding experiment artifacts. No worker pool is created.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node --test --test-concurrency=1 test/switchback.test.js
node season7/switchback/train.js 6
node season7/switchback/verify.js 6
```

The verification runner uses fresh seeds, both originals and three new mutations per family, and adds jitter as a held-out mode. Each pilot plays both seats on every start to a 1,500-tick cap. Groupings follow the existing Polar modes. Clean combines center, open, physics and clean. Delayed combines short, uneven and jitter. Sampled combines sampled and half. Burst uses burst alone. The verification JSON includes separate per-mode entries, including clean itself. The 4,000-draw paired bootstrap resamples starts within modes with seats kept together. These intervals describe this policy mix and are not adjusted for multiple subgroup checks. Conversion grids are ordered loss, draw, win with baseline rows and Switchback columns.

## Frozen results

Across 480 matched starts (960 games per policy), Switchback scored 78.33%, Sextant GRU 73.75% and original Turnstile on the same GRU 75.31%. Each draw counts half. Switchback lost 88 fewer games than Turnstile, at the cost of 30 fewer wins. Against Sextant it won 116 more games and lost 28 more. It improved the pooled score over both. Superiority over Turnstile on changed opponents alone remains uncertain. Switchback matched Sextant on delayed and burst delivery in this panel. There is no evidence of an advantage over Sextant in those settings.

| Slice | Sextant W/L/D | Turnstile W/L/D | Switchback W/L/D | Gain vs Sextant, pp [95%] | Gain vs Turnstile, pp [95%] |
|---|---:|---:|---:|---:|---:|
| all | 548/92/320 | 694/208/58 | 664/120/176 | 4.58 [3.23, 5.94] | 3.02 [0.68, 5.47] |
| original | 131/28/81 | 162/64/14 | 168/35/37 | 6.25 [3.96, 8.75] | 7.29 [1.88, 13.33] |
| changed | 417/64/239 | 532/144/44 | 496/85/139 | 4.03 [2.29, 5.63] | 1.60 [-0.83, 4.03] |
| Twin | 336/33/111 | 391/74/15 | 388/41/51 | 4.58 [2.92, 6.25] | 3.13 [0.52, 5.94] |
| Triplet | 212/59/209 | 303/134/43 | 276/79/125 | 4.58 [2.40, 6.67] | 2.92 [-0.94, 6.67] |
| clean | 185/7/192 | 304/44/36 | 296/32/56 | 11.20 [7.94, 14.45] | 0.52 [-2.60, 3.65] |
| delayed | 144/44/100 | 184/91/13 | 144/44/100 | 0.00 [0.00, 0.00] | 1.22 [-3.99, 6.60] |
| sampled | 168/12/12 | 157/35/0 | 173/15/4 | 0.52 [-1.56, 2.34] | 9.38 [3.65, 15.10] |
| burst | 51/29/16 | 49/38/9 | 51/29/16 | 0.00 [0.00, 0.00] | 5.73 [2.08, 9.90] |

Verification consumed 2,880 games (2,416,010 ticks). Together with training, the experiment ran 4,368 games and 3,688,269 ticks, excluding unit tests. All measurements are in the offline simulator.
