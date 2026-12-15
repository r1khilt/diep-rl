# Gyre · Spread Shot self-play

Windrose finished near even against Spread Shot on the [full roster](../windrose/README.md). Gyre trains a separate response for each of three observed frame patterns. This pilot did not establish an upgrade.

| Development comparison | Games each | W / L / D | Score | Change from Windrose in percentage points with 95% interval |
|---|---:|---:|---:|---:|
| Windrose | 420 | 180 / 144 / 96 | 54.29% | Reference |
| Fixed parameters | 420 | 208 / 177 / 35 | 53.69% | −0.60 [−4.52, 3.33] |
| Evolved neural correction | 420 | 185 / 160 / 75 | 52.98% | −1.31 [−4.76, 2.38] |
| Same controller with correction removed | 420 | 181 / 161 / 78 | 52.38% | −1.90 [−5.36, 1.67] |

The fixed response looked promising on irregular frames alone, scoring 61.67% versus 53.33% on that subset. On 400 more paired starts in the same five conditions, it scored **57.06% versus 55.38%**, a difference of +1.69 [−1.13, 4.38]. Only the irregular-frame response changed in this follow-up. Both comparisons use the training opponent roster and fresh starts. Each win earns one point and each draw earns half. The intervals resample starts within each opponent and setting, keeping both seats together.

## Design

[PrismArc](../prismarc/README.md) recognizes a Spread Shot pattern from the visible fan, then chooses a response. If every delivered interval so far spans one tick, the regular response uses Breakwater. A consistent two-tick interval enables a Swell variant. Other intervals use a separate Swell and Drift combination. The selector never receives the transport profile, actual opponent, seed or arena state. At a switch it replays the most recent 64 or fewer delivered frames to initialize the chosen controller.

Three independent fixed-parameter populations and three populations with a neural correction train on the same five rival identities. Each seed range is disjoint. The optional network reads relative motion, pressure in both directions, health, arena position and elapsed observed time. It uses six hidden units to adjust four values. Those values are the desired range, lateral movement, response to predicted danger and trust in the pilot's command. The parameters evolve by mutation and recombination. The stripped control preserves every other parameter of its trained counterpart.

Each generation includes the frozen Windrose control. All proposals see both seats of the same starts. A shortlist including the control and an incumbent receives a fresh set of starts. Every fifth challenge is reserved for Windrose and another for uniform sampling. One slot in five draws a recent elite when available. Remaining draws favor difficult opponents with weight 0.15 plus the square of one minus recent score. The score estimate is updated after the longer comparison. This is a small adaptation of [prioritized fictitious self-play](https://www.nature.com/articles/s41586-019-1724-z).

Search fitness combines terminal outcome and a bounded remaining health difference. The final rank gives 20% weight to performance against the worst quarter of opponents sampled. The later qualification recipe uses only game points and weights its weakest rival at 15%. It reverts to Windrose if either the overall score or conservative rank fails to improve. Five further opponents are reserved for subsequent evaluation.

## Reproduction

From `rikhil/` after [setup](../../README.md#setup), reconstruct all 12 runs and the two paired comparisons with

```sh
node --test --test-concurrency=1 test/gyre.test.js
node season7/gyre/selection.js report pilot gaptest
```

The pilot has 3,264 training games. The six small smoke runs add 456 and the two comparisons add 3,280. To repeat in a disposable checkout with fresh output paths, use

```sh
export S4_MAX_WORKERS=2
node season7/gyre/recipe.js run smoke 0 6
node season7/gyre/recipe.js save smoke 0 6
node season7/gyre/recipe.js run pilot 0 6
node season7/gyre/recipe.js save pilot 0 6
node season7/gyre/selection.js run pilot gaptest
```

The larger recipe uses three restarts of each variant, 30 generations, 22 proposals and six shortlisted policies. Run `node season7/gyre/recipe.js show train 0 18` to inspect all 319,680 planned games without launching. Replace `show` with `run` to train locally. The launcher also accepts a bounded subset of indices. Each complete generation can resume after interruption. The audit rebuilds the random draws, proposals, elite history, opponent sampling and match counts from the saved rows.

## Replaying the larger runs

The first six full-rate runs include 106,560 training games over 180 generations. The candidates enter a separate 12,000-game qualification panel against the training roster. Their within-generation scores are selection statistics. They cannot establish an improvement against new opponents.

The first audit failed because the same JavaScript random draws gave slightly different values for sine and logarithm intermediates on two builds of Node 26.5. [The sampler](gaussian.js) implements the parts of fdlibm used for the Box–Muller transform. The smoke and pilot recipes reproduce the original fused arithmetic. The larger jobs use separate multiplication and addition. Each generation still has to match both its proposal digest and its selected state digest exactly. Only the sampler uses this arithmetic. Physics and policy inference still use ordinary JavaScript math.

Verify the six saved populations and inspect the panel without running duels.

```sh
node --test --test-concurrency=1 test/gyre.test.js
node season7/gyre/selection.js show trainregular
```
