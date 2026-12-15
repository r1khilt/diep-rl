# Estuary

Armor is the most promising new single pilot. It had the highest average across two equally weighted evaluation panels. It beat School consistently in the peer panel, where it scored below half against the other three references. The comparisons with Rapid5 and Sundial remain inconclusive. The learned pre-game mixture beat uniform sampling but has no clear advantage over Swift, the best training single. These are simulator results.

## Result on held starts

The [opening design](FIRST.md) describes the 14-pilot league and new responses. The [screen](screen.json) advanced Armor and Anchor. The [training matrix](league.json) used 16 opponents with paired starts, including four references. [policy.json](policy.json) freezes the actor hashes, centered training matrix, named single pilots, nine-player uniform distribution, unrestricted maximin solution and regularized solution. The latter minimizes vulnerability to a rival that samples from the fixed prior 65% of the time and can otherwise place its full mass anywhere. The two sides of the training game bound the centered value between 0.11818 and 0.11888. This gap measures numerical convergence, not sampling error.

For each match draw one complete actor independently before spawning. The regularized solution selects Anchor with probability 57.09% and Armor with 41.94%. The remaining 0.97% is distributed over seven pilots. We used the full weights without rounding. For each held start, opponent and seat we ran every actor separately through the registry and simulator. The mixture score is its exact expected payoff on those records, so evaluating mixtures adds no simulated games.

The [reference panel](peers-report.json) covers Haven2, Rapid5, Sundial and School. The [variant panel](variants-report.json) covers twelve disjoint trained cohort actors and Osprey. Both use arena, open, short, jitter, near, far, loss and uneven conditions. None of these modes appeared in Estuary training. There are 256 reference games and 416 variant games per actor. Each start uses both seats. The [combined calculation](combined.json) assigns half of the total weight to each panel, as in the training prior. This additionally reports the worst observed opponent mean across the 17 opponents and a guarded score using 65% combined mean and 35% worst mean.

| Pre-game choice | References | Variants | Combined | Worst opponent |
| --- | ---: | ---: | ---: | ---: |
| Armor | 56.64% | 90.26% | 73.45% | 47.66% |
| Anchor | 52.15% | 89.78% | 70.97% | 43.75% |
| Regularized | 54.04% | 89.98% | 72.01% | 45.46% |
| Maximin | 52.41% | 87.42% | 69.91% | 44.09% |
| Uniform | 52.00% | 86.35% | 69.17% | 45.49% |
| Swift | 53.52% | 89.78% | 71.65% | 48.44% |
| Haven2 | 52.34% | 89.42% | 70.88% | 47.66% |
| Rapid5 | 54.30% | 91.35% | 72.82% | 44.53% |
| Sundial | 54.30% | 89.54% | 71.92% | 50.00% |
| School | 36.33% | 56.73% | 46.53% | 26.56% |

Armor scored 81 wins, 128 draws and 47 losses on the reference panel. Its scores against Haven2, Rapid5, Sundial and School were 47.66%, 48.44%, 49.22% and 81.25%. First and second seat scores were 57.81% and 55.47%. The variant panel yielded 355 wins, 41 draws and 20 losses, with seat scores of 89.18% and 91.35%. A draw counts half. High draw rates matter when interpreting these results.

The paired 95% intervals use 4,000 bootstrap replicates, within each opponent and condition, resampling the two seats of each start together. They describe uncertainty over starts for this fixed roster. The combined differences in percentage points were +2.57 against Haven2 [0.04, 5.09], +0.63 against Rapid5 [−2.13, 3.43], +1.53 against Sundial [−1.05, 4.14], and +1.80 against Swift [−0.75, 4.43]. Regularized beat uniform by 2.84 points [1.52, 4.25] and Swift by 0.36 [−1.94, 2.77]. These exploratory intervals do not adjust for comparing several pilots. Selecting the best observed average also introduces selection bias.

## Run a pilot

Armor equips Spread Shot class 42 with stats `[0,7,7,7,3,5,4,0]`. Its slower projectile speed buys durability. The controller wraps Sundial with Ballast lead 0.28 and uses the frozen Stout Trim movement network. Anchor uses level 4 projectile speed, lead 0.4 and a small approach adjustment on Haven2. Both definitions live in [field.js](field.js). The simulator must use the chosen actor's build before creating the agent.

```js
import {createAgent} from './season4/agents.js'
import {load} from './season7/estuary/run.js'
import {draw} from './season7/estuary/deploy.js'
const policy = load('policy')
const {id, actor} = draw(policy, Math.random(), 'Robust')
// Use actor.build at spawn and the actual arena side in the registry.
const pilot = createAgent(actor, 3000)
```

For a fixed Armor choice use `draw(policy, 0, 'Armor')`. No opponent label or future observation is required. The actor digest is `b6e61a9d8fdd4a3253803ce7fd058d07678f8b9da0f78a5c62634131c0bc1876`.

## Replay and timing

Each packet stores its configuration, exact actor digests, numeric results and usage. Reconstruct the row order with schedule(config). Within a row use the index in its ids array. Fields are outcome, ticks, timeout indicator, own terminal health and rival terminal health. For example, [peers.json](peers.json) records[24][7] uses Armor against School at seed 2070040012, arena mode, seat 0. It ended in a win after 145 ticks with 109.04496000000123 health. The packet digest is `8dfc8edce00f93be2e6a74abaf71b464ce08aab1ef0c071b375e195e0b8b841e`. The record command below verifies all fields and prints the digest. Row 25 uses the opposite seat.

The main [audit](audit.json) counts 12,036 simulation games, 7,558,692 ticks and 3,320.470 summed worker seconds. It verified 68 exact paired examples. The timing run reproduced 144 more terminal rows, 16 clips per actor. We measured only registry action calls over each actor's own delivered histories, excluding construction and simulation. Two warmups preceded five measured passes. Median microseconds per frame were 223.76 for Armor, 187.09 for Rapid5, 190.41 for Sundial and 147.67 for Haven2. Regularized costs approximately 199.61 using a weighted average of those actor medians. Different clip lengths and concurrent machine load limit comparisons. Timing and replay games are excluded from the main counts.

## Commands from rikhil

The opening league through policy.json uses the commands in [FIRST.md](FIRST.md). Existing records suffice for tests, deployment and replay. The assessment command regenerates both evaluation panels. The cost command rebuilds timing data. The default replay checks all schedule and outcome arithmetic and paired examples per mode. Append `--full` to replay.js to rerun every main match.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test --test-concurrency=1 test/estuary.test.js season7/estuary/checks.test.js season7/estuary/mechanism.test.js
node --single-threaded-gc --v8-pool-size=1 season7/estuary/deploy.js 0 Armor
node --single-threaded-gc --v8-pool-size=1 season7/estuary/record.js peers 24 Armor
for stage in assess combined cost replay; do
  node --single-threaded-gc --v8-pool-size=1 "season7/estuary/$stage.js" || exit 1
done
```

## Factory follow-up

After seeing the peer scores, we tested six fixed actors on fresh starts across all fourteen modes. Each actor played School, Pursuit, Pincer and three independently mutated Factory pilots, three starts per mode and rival with both seats. These [3,024 games](factory.json) are separate from the primary comparison. The [Factory report](factory-report.json) pins all pilot digests and the packet digest `0cd1b5154093abae015cdbfd725793239db2d8e450fa8da71b93748e95ebf053`.

| Pilot | W/D/L | Score |
| --- | --- | ---: |
| Sundial | 376/0/128 | 74.60% |
| Rapid5 | 399/3/102 | 79.46% |
| Stout | 399/3/102 | 79.46% |
| Plain | 417/1/86 | 82.84% |
| Lead | 417/1/86 | 82.84% |
| Armor | 417/1/86 | 82.84% |

The stat change explains the Factory result. Plain equips Sundial with the same level-three build as Armor, with lead set to zero and no Trim network. Lead adds the 0.28 correction. Armor adds Trim. All 504 corresponding terminal records were identical across these three arms, including ticks and both health values. This does not establish equivalence against other classes. For this focused matchup, the simplest tested choice is `players.Plain` from [factory.js](factory.js).

Armor gained 8.23 points against Sundial [5.46, 11.11] and 3.37 against Rapid5 [0.99, 5.85]. It scored 83.73% and 81.94% in the two seats. Against School alone the score was 59 wins and 25 losses, 70.24%, with a 14.29-point advantage over Sundial [5.95, 22.62]. On the three new mutations the gain was 5.95 points over Sundial [2.78, 9.13] and 2.98 over Rapid5 [−0.20, 6.15].

Run the first command to regenerate the follow-up. The second validates archived records and replays 168 examples, six pilots in both seats for each mode. Add `--full` for all 3,024 rows. The last command reproduces the specific School loss in records[0][5], seed 2070070000, seat 0, center mode, 353 ticks.

```sh
node --single-threaded-gc --v8-pool-size=1 season7/estuary/factory.js
node --single-threaded-gc --v8-pool-size=1 season7/estuary/factory.js --check
node --single-threaded-gc --v8-pool-size=1 season7/estuary/record.js factory 0 Armor
```

The follow-up used 693,642 ticks in 229.548 worker seconds. Across both studies the total is 15,060 games, 8,252,334 ticks and 3,550.018 worker seconds. Counts exclude timing and verification replays.
