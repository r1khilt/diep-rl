# A mixed strategy for the 1v1 league

A direct winner can lose to a different specialist. This experiment asks whether committing to a distribution over complete pilots protects the bot against a rival who knows that distribution. Each draw selects the build and controller together, before the first frame. The bot cannot change builds after observing an opponent.

## Protocol

The [pilot lineup](recipe.js) has eight entries. The larger version has 21. Training gives every pair an equal number of layouts and both seats, including controls against themselves. Training uses three symmetric settings. A payoff is one for a win, one half for a draw and zero for a loss. The reverse pairing uses fresh starts. Average both estimates so that opposite payoffs add to one. Do this only on symmetric training settings.

The [solver](solve.js) starts with Helios Press and repeatedly adds the best response from each side of the measured pool. It solves the restricted zero-sum game by simplex, checking both best-response bounds on every expansion. It verifies the final value independently on the full matrix. This is a finite double-oracle experiment. The solver can only protect against policies in its training pool. Learning a new response requires more simulator games.

The test compares the following frozen choices.

* **Press** always uses the reference pilot.
* **BestAverage** maximizes mean training score against the pool.
* **Uniform** gives every pilot equal weight.
* **Nash** maximizes the minimum training score against a single rival.
* **Balanced** maximizes 65% worst-rival score plus 35% mean score.

For each evaluation start we simulate every candidate in both seats. The reported score averages the outcomes under the frozen probabilities. This integrates out the randomness of choosing a pilot. No extra games are counted for mixture scores. The intervals resample starts within opponent and timing cells 4,000 times, pairing seats and strategies. The worst-rival score can be noisy with a small number of starts per cell. An exact solver certificate pertains to the training matrix only.

The [policy-space response oracle paper](https://arxiv.org/abs/1711.00832) describes how training new best responses can extend this finite game.

## Pilot results

The [training game](fit.json) used 1,152 duels on three settings. Parhelion had the highest mean training score. The [equilibrium](pilot-policy.json) assigned 5/22 to Juno, 4/22 to Parhelion and 13/22 to Corona. The balanced objective selected the same distribution. The restricted game expanded from Press through Parhelion, Corona and Juno. Its final best-response gap was below 10⁻¹⁵.

The [retest](repeat.json) used 1,920 new duels with the same eight opponents and three settings. Each pilot played 240 games. Each mixture averages the same physical games. The worst column uses thirty games per pilot against that opponent.

| Strategy | Mean score | Worst opponent score | Mean change from Press with 95% interval |
| --- | ---: | ---: | ---: |
| Press | 53.33% | 43.33% | Reference |
| Best average, Parhelion | 57.71% | 48.33% | +4.38 points [−0.63, 9.17] |
| Uniform | 50.00% | 42.08% | −3.33 [−5.55, −1.15] |
| Nash and Balanced | 46.74% | 40.23% | −6.59 [−10.08, −3.20] |

The [frozen mixture](pilot-repeat.json) failed to improve either measure. Helios Five held it to 40.23%. The finite-game guarantee was sensitive to the payoff estimates from just three training starts per cell. The mixture remains useful as a fixed opponent for training new responses. Parhelion is the more promising choice on this roster. The interval for its mean advantage still includes zero.

## Reproduce in a clean checkout

Run these commands from `rikhil/`. Only `fit.json` is available to the training function. The other four input files supply separate comparisons. The held-out timing and opponent panels are development studies, independent of any closed benchmark.

```sh
node --test --test-concurrency=1 test/metagame.test.js
S4_MAX_WORKERS=1 node season7/metagame/recipe.js run fit
node season7/metagame/fit.js fit pilot
S4_MAX_WORKERS=1 node season7/metagame/recipe.js run repeat change base speed
node season7/metagame/fit.js fit pilot repeat change base speed
node season7/metagame/fit.js verify pilot repeat change base speed
```

Run `node season7/metagame/recipe.js show` to inspect the larger schedules and exact game counts without starting them.
