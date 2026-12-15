# Bulwark design

Both players receive every second frame with two ticks of command delay.
Compare Aurora and Bastion against Balanced Quay and Early Pincer using
both seats on each of 96 development seeds. Reuse each seed across open
spread and large shape-rich spread. Starts may differ physically across
layouts. Cluster all uses of a seed together for estimation.

The opening gate can use only a player's first rounded observation. A
constant arm, a split on visible neutral objects, and shallow decision
trees can be scored exactly by choosing between the two complete games
on each assignment. Learn the sign of the score advantage, with draws
worth half a point. Split training and validation by seed across seats,
conditions and opponents into six folds. Use held-out gate decisions to
select the strongest nonconstant family, refit on all development records
and freeze it. Compare against both constant choices. No secondary labels.

On 128 new seeds beginning at 1391000000 replay both parent policies on
each assignment. Recompute the gate from the initial camera, independently
check command-dispatch samples and report separate paired gains in each
mode with 4,000 whole-start bootstrap replicates. The primary comparison
is the frozen gate versus always using Bastion in large shape-rich spread.
Also compare never using Bastion in that mode. Open spread and combined
outcomes are diagnostics. A gain claim needs a positive 95% lower bound.
Do not pool training and confirmation starts.

## Additional guard before confirmation

The fitted gate uses Bastion only if at least four shapes overlap a broad
lane to the visible square. It would always bypass the specialist even
in completely clear central arenas. Also inspect a deployment-safe variant
that always preserves the parent on clear frames and otherwise applies
the fitted gate. Compare against a simpler rule retaining the parent on
clear frames and bypassing it whenever any arena shape is visible. These
extra choices are exploratory. Keep the predeclared primary gate fixed.
