# PrismShift

PrismShift learns which aim controller to use for the next 48 ticks. It leaves movement to the frozen Intercept pilot. The existing Cascade dispatcher accepts local.json directly. For a standalone factory, pass createPrismShift(weights,side,base) the same base used by Cascade, constructed by removing the cascade key and passing the remaining weights and side to createAgent. Only delivered frames are used at runtime.

Each example contains three matched outcomes. Reward is damage balance divided by 70 plus 0.75 times terminal result. Divide each advantage over Intercept by the within-start, within-seat reward standard deviation with 0.16 added to variance. This limits extreme targets while preserving ties. Eight deterministic nonlinear random feature maps with two 64-wide tanh layers each fit separate ridge readouts. Pick the best predicted advantage less 0.25 ensemble standard deviations, falling back to Intercept at zero. Ensemble dispersion reflects feature choices only. It is not a calibrated confidence bound.

## Reproduce from rikhil/

Use the six saved Cascade shards, or regenerate them with their original seed allocation only when coordinated with Cascade.

```sh
for run in 01 02 03; do
  name=cascade-r$run
  node season7/cascade/scale.js "$name" "$run" 4096 2048
  for shard in 0 1; do
    S4_WORKERS=2 node season7/cascade/shard.js "$name-s00$shard" "runs/s7/$name-in.json" "$((2048*shard))" 2048
  done
done
node season7/prismshift/train.js 01,02,03 2
node --test test/prismshift.test.js
node season7/prismshift/evaluate.js 2 1450100000
```

For larger approved workers set S4_DEDICATED=1 and set both S4_MAX_WORKERS and S4_WORKERS to the allocated thread count. Evaluation with arguments 128 1450200000 uses 12,288 games on 1,536 fresh starts. Training takes comma-separated run IDs and the number of contiguous shards per run. Keep the original checkpoints before rerunning as training and evaluation replace local artifacts.

## Evidence

training.json records hashes and usage from reused data, not additional games. The validation fold reserves the last 16 of each 64 starts, including both seats, before fitting. On 5,322 eligible held-out decisions, estimated raw reward gain over Intercept was 0.0042. This evaluates one intervention followed by frozen continuation, not the effects of repeated deployment.

results.json records the separate simulator check. All four agents face the same three opponents, including self-play for two controls. Each start is played from both seats at full rate for up to 1,500 ticks. Intervals resample paired starts within each mode. This small panel is exploratory.

The 192-game run used 214,415 new ticks. PrismShift scored 45.83% (13 wins, 17 losses, 18 draws), versus Orbitals and Cascade at 51.04% each and Facets at 43.75%. All paired 95% bootstrap intervals include zero. Keep as a research control only.

## Knockout training

Run `node season7/prismshift/race.js 1` from rikhil/. Use only on authorized compute. A dedicated worker can set S4_DEDICATED=1, S4_MAX_WORKERS and S4_WORKERS to its allocated CPU count. A scale of 4 multiplies the number of fresh starts in every stage by four, including confirmation. Re-running a larger scale reuses smaller-scale seeds and replaces the summary and policy. It is not an independent replication.

The tactical variant uses Orbitals for aim throughout. A finite policy search learns a single set of movement weights for the entire duel. At each frame these determine how to balance projected incoming fire, distance, lateral motion, prior movement and projected pressure on the rival across nine movement options. No enemy ID enters the policy. Eleven candidate configurations challenge frozen Orbitals. Rank by pooled knockout points over all development starts played so far, with the same schedule for every survivor. Retain five after 32 starts, two after another 80 and one after another 160. The baseline continues every round. A sole survivor is saved before confirmation even if it is weaker. Load tactical.json directly through createAgent. The model needs no pilot from the initial PrismShift experiment.

Four modes crossed with Facets, Intercept, Orbitals and Cascade give 16 cells. Each uses both seats per seed. Confirmation compares only the preselected survivor and frozen Orbitals on 512 new starts, 32 per cell. A win earns one, a loss zero and any draw half. No damage reward enters selection. The summary uses 4,000 paired bootstrap samples grouped by start and stratified by mode. Full records live in ignored runs/s7/prismshift-race-* files. Adoption requires the lower paired 95% bound above zero.

### Confirmation result

Kite won development (2,688 games, 3,439,214 ticks). It sets gap 530, drive 3.5, slide 0.4 and danger 15. In the separate 2,048-game confirmation (2,567,346 ticks), each policy played 1,024 duels.

| Policy | Wins | Losses | Draws | Points |
| --- | ---: | ---: | ---: | ---: |
| Frozen Orbitals | 323 | 293 | 408 | 51.46% |
| PrismShift Kite | 197 | 136 | 691 | 52.98% |

The paired gain was 1.51 percentage points (95% interval −0.93 to +4.10). Kite reduced losses at the cost of substantially fewer wins. It missed the adoption threshold. Keep frozen Orbitals for the baseline. The race totaled 4,736 games and 6,006,560 ticks in 1,121 seconds on two simulation workers.
