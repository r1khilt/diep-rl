# Dual and Rapid at lower projectile speed

Dual4 is a Factory specialist candidate. The evidence does not establish an overall improvement over Dual5. The two-tick panel favors Dual4 if Factory, Spread Shot and other classes get equal weight, while Dual5 leads when every trained opponent gets equal weight. The follow-up panel does not clearly distinguish the two.

## Protocol

The only opponents are the 48 actors returned by trainingLines in Sundial pressure. Twelve opponents were used for screening. The remaining 36 disjoint actors comprise three evolved Factory lines, ten Spread Shot mirrors and 23 other difficult pilots. Every pair of actors plays both physical seats on the same seed. All decisions after equip are made by the standard camera controllers via createAgent.

The [screen](screen.json) tests eight arms with a single paired start per opponent and mode. At each projectile speed three, four and five the Rapid and Dual pair equips identical stats and the same Trim checkpoint. Dual uses the two-tick Gyre controller together with its regular-frame variant. Rapid uses Variable. Armor is the Sundial level-three actor from Estuary. DualLead adds the same 0.28 lead adjustment to Dual3. Within each opponent family, selection gives 75% weight to the four two-tick modes and 25% to center and burst. Each family then receives one third of the total score. The [ranking](choice.json) takes the strongest challenger to Rapid5, Dual5 and Armor, with Dual4 at 92.32%, Dual3 at 91.75% and Dual5 at 89.80%.

The [main panel](main-report.json) uses half, sampled, near and far with three new paired starts per opponent and mode. The [shift panel](shift-report.json) uses open, physics, loss and uneven, all omitted during selection, with two paired starts per cell. Each opponent scores one for a win and half for a draw. Overall.mean and the two seats weight individual pilots equally. Overall.balanced and Overall.delta use equal family weight. A family-specific delta weights its pilots equally. Paired 95% intervals resample both seats together within each mode and rival over 4,000 replicates. They measure uncertainty from starts for these particular opponents.

## Transfer results

| Panel and actor | W/D/L | By pilot | By family | Factory | Mirrors | Others |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Main Rapid5 | 760/67/37 | 91.84% | 90.72% | 88.89% | 90.42% | 92.84% |
| Main Dual5 | 766/60/38 | 92.13% | 91.06% | 88.89% | 91.46% | 92.84% |
| Main Armor | 719/127/18 | 90.57% | 91.72% | 97.22% | 86.46% | 91.49% |
| Main Dual4 | 743/89/32 | 91.15% | 92.46% | 97.22% | 88.75% | 91.39% |
| Shift Rapid5 | 509/37/30 | 91.58% | 89.50% | 85.42% | 90.00% | 93.07% |
| Shift Dual5 | 513/36/27 | 92.19% | 90.22% | 85.42% | 92.19% | 93.07% |
| Shift Armor | 497/67/12 | 92.10% | 91.83% | 93.75% | 88.13% | 93.61% |
| Shift Dual4 | 509/46/21 | 92.36% | 91.17% | 89.58% | 90.31% | 93.61% |

On two-tick starts Dual4 scored 70 wins and two losses against Factory, gaining 8.33 percentage points on Dual5 [2.78, 13.89]. Its mirror delta was −2.71 [−6.04, 0.42] and other-class delta −1.45 [−3.17, 0.27]. Balanced gain was +1.39 [−0.83, 3.51]. Its first and second seat scores were 90.74% and 91.55%. The fresh two-tick mirror difference between Dual5 and Rapid5 was +1.04 [−2.71, 4.58] on these ten pilots.

In the shifted panel Dual4 gained 0.95 points by family over Dual5 [−1.97, 3.97], with 92.88% in the first seat and 91.84% in the second. Only three held Factory actors were tested. More diverse pilots are needed before generalizing the advantage. The pilot has to be chosen before spawn, without observing a hidden opponent identity.

## Replay and cost

The [audit](audit.json) covers 6,912 games, 4,059,186 ticks and 1,354.492 worker seconds, excluding verification and timing. It regenerated the selection, both reports and 480 exact game rows. Five tests passed. The [timing run](timing.json) captured 24 clips per pilot across three families, four two-tick modes and both seats. It reproduced those results and measured median controller time over five passes after two warmups, excluding physics. Dual4 took 99.95 microseconds per delivered frame, Dual5 91.70, Rapid5 129.40 and Armor 137.06. These timings use each actor's own histories and can vary with host load.

To use Dual4, import players from recipe.js and equip players.Dual4.build before passing players.Dual4 to createAgent. Its Spread Shot stat line is `[0,7,7,7,4,5,3,0]`. The actor digest is `6180e362727953fd4ff9d87b9c0307cf4e86d2038cd5b63c5206ab1b4c384b6e`. In [main.json](main.json) rows[30][3] is the first-seat game against Line11ChampionQuay at seed 2143100015 in half mode. It ended in a win after 259 ticks with 155.50800000000203 health. Index 31 uses the other seat.

From rikhil, use the following commands. run.js and study.js rebuild the packets and reports in place. Append `--full` to verify.js to replay all 6,912 games.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node --single-threaded-gc --v8-pool-size=1 --test season7/estuary/low/low.test.js
node --single-threaded-gc --v8-pool-size=1 season7/estuary/low/record.js main 30 Dual4
for stage in run study verify timing; do
  node --single-threaded-gc --v8-pool-size=1 "season7/estuary/low/$stage.js" || exit 1
done
```
