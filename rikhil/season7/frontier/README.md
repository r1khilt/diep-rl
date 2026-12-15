# Frontier · comparing camera pilots on the same opponents

**Kestrel is the strongest single-pilot candidate on the combined measure.** Rook is close. Which of them leads depends on the spawn setting and how much weight the eight Spread Shot entries get. Gale scored 58.33% against Kestrel, with a wide 95% interval from 43.75% to 72.92%.

This offline analysis reads the [saved round robin](../../dashboard/s7-checks.json). All 11,520 outcomes came from 24 shared starts, 120 pilot pairs, both seats and two spawn settings. The [camera benchmark](../fairness/README.md) describes the original simulations. Frontier runs no games, changes no controllers and uses no training labels.

## What changes the ranking?

A win earns one point, a draw half a point and a loss zero. For the league score, each distinct opposing pilot gets equal weight. For the class score, each represented opponent tank class gets equal weight, divided across its pilots. The balanced score averages these two measures equally. This choice is a sensitivity check. It does not estimate how often a player would meet each class online.

| Setting | Kestrel league | Kestrel class | Kestrel balanced | Rook league | Rook minus Kestrel on shared opponents, balanced |
|---|---:|---:|---:|---:|---:|
| Native | 71.88% | 73.26% | 72.57% | 70.76% | −2.71 pp [−4.75, −0.63] |
| Settled | 69.87% | 72.17% | 71.02% | 70.16% | −1.45 pp [−3.58, +0.61] |
| Both, equally weighted | 70.87% | 72.72% | 71.79% | 70.46% | −2.08 pp [−4.08, −0.06] |

The two settings share every start. Native retains the sibling simulator's original camera flags. Settled clears the temporary deletion flag on both cameras to prevent self-damage from the initial automatic drones.

- The raw 16-pilot results match the dashboard. Kestrel and Pulse produced identical outcomes against every shared rival in both seats across both settings, plus a seat-symmetric encounter against each other. We count that outcome profile once. This is an empirical equivalence on this panel. The two programs may differ under other timing or opponents.
- After that removal, the leaderboard averages over 14 opponents per player. A head-to-head comparison of two pilots uses the same 13 opponents for both, omitting their direct encounter. Direct results appear separately. Removing the only representative of a class also removes that class from the paired comparison.
- The combined league-only gap for Rook minus Kestrel is −0.44 points [−1.84, +1.00] on common opponents. Giving classes equal weight widens it to −3.72 points [−6.43, −0.99]. The balanced gap is small enough to include zero after adjusting for the full comparison set.
- As a sensitivity check, complete-linkage clustering requires at least 90% identical seat-aligned outcomes between **every** pair in a same-class cluster against shared opponents. Cross, Rook and Kestrel formed one cluster. Bolt and Dance formed another. Splitting each cluster's weight among its available members gives Kestrel a combined balanced score of 72.98%. It remains first. Outcome agreement can reflect easy wins or frequent draws.
- Wins minus twice losses is a separate diagnostic, expressed per game. Under the combined league weights it gave Kestrel +0.140, Rook +0.132 and Cross +0.107. It does not enter the house scores or the zero-sum game.

## Mixed strategies and counterplay

A mixture chooses a complete pilot before a game. The payoff matrix subtracts half a point from each observed score and gives identical pilots zero centered payoff. The [zero-sum solver](../exploiters/equilibrium.js) finds a distribution minimizing the largest score an opposing pilot in this roster can earn. Exploitability is that best response's score above 50%. A fitted equilibrium has zero empirical exploitability by construction.

| Data used for fitting | One equilibrium mixture | Best fixed reply over four held-out folds |
|---|---|---:|
| Native | Cross 66.67%, Citadel 23.81%, Gale 9.52% | Gale 53.86% |
| Settled | Kestrel 60.87%, Citadel 17.39%, Gale 21.74% | Gale 53.71% |
| Both | Kestrel 66.67%, Citadel 19.05%, Gale 14.29% | Gale 52.60% |

Each fold holds out six complete starts. Training retains every original pilot name so the full-data alias check cannot affect fold membership or strategy eligibility. A single best reply is selected after averaging the out-of-fold scores across all folds. This hindsight maximum can overstate the score of a reply chosen in advance. Allowing the reply to change after seeing each held-out fold raises the combined score to 62.43%. These are empirical calculations on a fixed roster. No mixture was deployed.

The composition is unstable. Applying the native mixture to settled results gives Citadel 52.78%. Reversing the direction gives Citadel 55.07%. Requiring 10% of the optimized distributions to follow an equal-class prior gives an unconstrained opponent 51.82% in the combined matrix. In 300 whole-start bootstrap samples, the fixed combined mixture's best-response advantage had a median of 3.27 points and a 95th percentile of 9.33 points. These percentiles describe sensitivity to the sampled starts.

## Inference and reproduction

All paired differences use challenger minus reference. The 4,000 bootstrap resamples move all records from one opening together, including both seats, all pilots, and both spawn settings. Opponents and the alias partition stay fixed. The individual intervals are percentile intervals. The simultaneous bands use the 95th percentile of the largest absolute centered bootstrap error across 14 challengers, three weightings and three settings. That gives a conservative common half-width of 11.78 points. It does not cover later searches over other pilots or weighting rules.

From `rikhil/`, use the following commands. The first displays the report. The second refreshes [results.json](results.json) from the checked-in archive. The third checks the exact reconstruction.

```sh
node season7/frontier/report.js
node season7/frontier/report.js - Kestrel --save
node --test test/frontier.test.js
```

The optional first argument accepts a path to another archive in the same compact format. The second chooses the reference pilot. Use `node season7/frontier/report.js - Rook --json` to print the full report with Rook as the reference.

Each pair's two vectors contain native and settled outcomes from the first named pilot's perspective in opening order, seat zero then seat one. The reader checks completeness, duplicate pairs, start identifiers and outcome domains, and recomputes saved counts when present. Reversing a game requires changing both the seat and sign. The compact source cannot independently prove the original simulator assignments or detect every possible permutation of valid outcomes.
