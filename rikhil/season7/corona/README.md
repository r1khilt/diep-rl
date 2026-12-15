# Corona · Factory movement learned from paired games

Corona improved on School by **15.27 percentage points on familiar opponents** and **11.10 on unseen pilots**. It reached roughly even play overall. Vortex, Rapid5 and Dual5 still won more than they lost. All measurements are local simulator duels, with no live games or sealed evaluations.

## Frozen players

Load model.json as weights and call createCorona(weights, side, createAgent) from index.js. The third argument is optional for that packet. The controller uses embedded reference parameters and public camera frames. It shares the existing simulator rules dependency with School. The model itself is under 4 KB. A bare local.json object also works with createCorona(params, side). For the fixed alternative use local.json's policy.arms.R0. The build is Factory with stats 5/7/7/7/7/0/0/0 throughout.

| Controller | Familiar pilots W/D/L | Score | Unseen pilots W/D/L | Score |
|---|---|---:|---|---:|
| School local |401/3/716|35.94%|442/4/730|37.76%|
| Estrel local |377/1/742|33.71%|415/4/757|35.46%|
| Estrel with School aim |399/3/718|35.76%|452/2/722|38.52%|
| Fixed R0 |543/3/574|48.62%|556/3/617|47.41%|
| Corona |572/3/545|51.21%|573/3/600|48.85%|

Each panel uses 14 simulation conditions equally, with eight new starts per condition for each familiar pilot and six per unseen pilot. Both seats play every start. Corona went 289/2/269 and 283/1/276 on familiar seats, 292/2/294 and 281/1/306 on unseen seats. The original Estrel control was added after the other four results and replayed on identical starts. No retuning followed. The unseen set includes related pilots and modified versions of a shared ancestor.

Changes in points, with paired 95% bootstrap intervals from 4,000 resamples of two-seat starts within opponent and condition, scoring draws as half.

| Corona over | Familiar | Unseen |
|---|---|---|
| School | +15.27 [12.28,18.35] | +11.10 [8.46,13.61] |
| Estrel | +17.50 [14.64,20.45] | +13.39 [10.71,16.11] |
| Fixed R0 | +2.59 [0.00,5.31] | +1.45 [−0.85,3.83] |

Most of the improvement comes from movement. The additional value of choosing a movement policy at runtime remains uncertain. On a separate 420-game ablation schedule Corona won 209 games. Removing escort terms and screening won 179 with one draw. Replacing speed information with a constant won 192 with one draw. Keeping just the selector intercepts won 200. These are exploratory comparisons.

## Method

Start from Estrel's movement pilot with School's fitted aim restored. Rank alternatives to its movement direction by projecting visible hazards with drag, estimating their speed from the camera, and checking for a likely crossing by a friendly escort. Learn how strongly to align movement with the escorts, respond to the opponent's movement and protect the low-health Factory. The aim commands remain with School.

A 1,560-game screen preceded 18 generations of 14 movement policies and two references on fresh two-seat starts. Each generation retains overall leaders and specialists against slow builds, faster builds and sparse camera delivery. Six finalists and restored Estrel then share 1,120 trajectories per arm up to the first decision at or after tick 20 with a tracked rival. Training checks equality of the 31 context features across arms. Paired outcomes estimate each correction's advantage over the restored pilot. Ridge regression uses five folds grouped by start, selecting regularization 160 and a 0.025 improvement threshold. The utility rewards wins, gives draws 0.2 credit and includes small health and duration terms. At runtime the pilot chooses once, then continually adjusts movement using new observations. It receives no opponent name, build, schedule identifier or outcome.

Development opponents were Vortex, Rapid5, Breakwater, Heavy and Shell. Additional opponents were Haven2, Arc, Dual5, Polar, Anchor3, Fortress and Slide4. Per-opponent counts and intervals appear in summary.json. The slow builds are local variants defined in panel.js.

Median controller microseconds per frame were 111.82 School, 111.75 restored Estrel, 140.86 fixed R0 and 139.04 Corona. Timing uses the same 140 School camera clips, seven passes after two warmups with order reversed each pass. Construction and physics are excluded.

## Reproduction

From rikhil with dependencies installed, the following regenerates JSON artifacts. To verify existing artifacts alone run audit.js and the test command. Passing full to audit.js replays every study game.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for stage in screen search train evaluate extra cost public audit
do
  node --single-threaded-gc --v8-pool-size=1 season7/corona/$stage.js || exit 1
done
node --single-threaded-gc --v8-pool-size=1 --test test/corona.test.js
```

public.js exports deployment(), audit() and comparison(). Its audit counts 43,560 games and 11,802,381 simulation ticks across screening, search, paired training, evaluation and ablations. Recorded batches took 4,916.57 seconds. Timing clips, tests and audit replays are excluded. The jobs and games fields refer to the same count.
