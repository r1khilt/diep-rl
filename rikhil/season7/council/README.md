# Council

Council chooses once between continuing Haven2 and handing control to Equinox or Kestrel. All three use Spread Shot with the identical allocation `[0,7,7,7,7,3,2,0]`. The registry constructs each pilot with createAgent. No build changes are possible during a duel.

## What the branches measure

Haven2 controls every delivered frame before tick 32. At the first unique living frame at or after 32, the selector observes 41 numbers. They describe own health, relative positions and velocities, counts of visible objects by size and shape, the arena edge and received frame timing. The selector never receives opponent names, seats, game seeds, simulation state or transport labels.

For a switch the chosen pilot receives the recorded opening frames in chronological order. Its opening proposals are discarded. Its first issued action is on the decision frame. Hidden states learned from speculative proposals may be imperfect. Every branch executes the same handoff code as the selector. It would be invalid to substitute a game played by the alternative from tick zero.

Each scheduled seat runs the simulator three times from the same seed. The runner checks opening commands, decision tick and feature vector against the continuing branch. It records all three terminal outcomes, lengths and health pairs. A game ending before a decision must agree exactly across all branches. Camera histories after a switch can diverge arbitrarily. The replay script independently runs the trained selector and checks its decision and terminal row against the selected branch.

## Training

Training uses 720 prefixes and validation 240, both against ten pilots in six modes. The two randomized regression forests predict each alternative's paired score change relative to Haven2. A win is one point and a draw half. Each forest uses 96 trees up to depth seven. Sampling keeps the two seats together. Leaf values shrink toward zero with four pseudo-observations. Inference chooses the highest margin strictly above a threshold, keeping Haven2 otherwise.

Among validation thresholds 0.06, 0.03, 0.01 and 0, selection maximizes the sum of paired score changes less 0.25 per worsened result. Ties prefer higher thresholds. At least one intervention is required to nominate an experimental candidate when possible. Haven2 separately measures permanent abstention. The static comparison always hands off to the stronger alternative on the training set, Equinox.

The chosen threshold 0.03 changed control in two of 240 validation games with no result changes. The 0.06 threshold never switched. Two exploratory alternatives address rare rescues. Relaxed allows margins above −0.02. Conditional fits only rows where that branch changed the outcome and uses threshold zero. It estimates a conditional score difference. Its magnitude is not an unconditional expected gain. Relaxed lost one net validation point and Conditional lost one. Neither changed the nominated model.

The fixed and fresh panels omit all six development modes. Fixed retains the training pilots, while fresh replaces every pilot with one of eight new mutations, Kitehawk and a Solstice mirror. Other covers the remaining 38 classes in three modes. Both seats appear throughout. Intervals resample starts within each opponent and mode with both seats together. Scores calculated by selecting from the archived three branches are not additional simulated games. An oracle count is the number of games in which at least one alternative improved the result, including partial rescues involving draws.

## Reproduce

From rikhil use one worker. These steps regenerate the packets in place. All code uses Node. For a complete independent replay of the learned policy on all evaluation games, add `--full` to replay.js before running the audit. The default includes every learned handoff and a deterministic sample of unchanged games.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test test/council.test.js
node --single-threaded-gc --v8-pool-size=1 season7/council/run.js train valid
node --single-threaded-gc --v8-pool-size=1 season7/council/fit.js
node --single-threaded-gc --v8-pool-size=1 season7/council/run.js fixed fresh other
for stage in report replay cost audit; do
  node --single-threaded-gc --v8-pool-size=1 "season7/council/$stage.js" || exit 1
done
```

## Findings

Keep Haven2. In training the forest converted 17 losses and gave up no wins. The gain disappeared outside training. Validation had 21 opportunities for improvement across 240 games. The chosen model found none.

| Held panel | Haven2 and Council W/D/L | Static Equinox W/D/L | Static Kestrel W/D/L | Council switches | Oracle opportunities |
| --- | --- | --- | --- | --- | --- |
| Familiar pilots, new modes | 276/8/36 | 239/15/66 | 149/9/162 | 5/320 | 14 |
| Fresh pilots, new modes | 421/11/48 | 356/36/88 | 263/27/190 | 5/480 | 18 |
| Other classes | 217/1/10 | 198/8/22 | 171/6/51 | 0/228 | 4 |

Council gained one win and lost one against the new Rocketeer, both in the first seat. Fresh score change was 0.00 percentage points with a paired 95% interval of −0.63 to +0.63 points. Both seat deltas were zero. The other held games had no outcome changes. Static Equinox lost 52.5 score points across the 480 fresh games. Lowering the margin to zero switched 28 times on fresh with zero net gain. Relaxed switched 89 times and lost four points. Conditional switched 24 times and lost two points. A stronger set of complementary pilots would be a better next experiment than expanding this particular training pool.

The archive contains 5,964 branch games, 1,988 matched seat prefixes, 2,787,218 ticks and 819.547 summed worker seconds. Training and validation used different seeds from every evaluation. Replays and timing clips are excluded from those counts. The archive uses only the three named pilots and their fresh common-prefix rollouts. A separate preliminary scouting group was discarded entirely.

On 9,373 shared frames across 40 clips, median per-frame costs were 31.01 microseconds for Haven2, 29.42 for Council and 28.11 for static Equinox over five measured passes after two warmups. Small differences on these clips can reflect measurement noise. The 95th percentile at the decision frame was 52.71, 173.25 and 1,343.12 microseconds respectively. Council rarely switches, so its decision percentile can omit expensive handoffs. Static timing shows the cost when replaying an opening on every game. Construction outside the action loop is excluded.

All seven tests passed. Full independent replay of all 1,028 held decisions reproduced the selected branch exactly for every game, including duration and both terminal health values.
