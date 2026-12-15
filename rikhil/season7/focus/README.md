# Matched forecast comparisons

Each comparison uses the same starts and opponents for all tested controllers. Draws are worth half a point. The paired 95% intervals resample a starting position, keeping both seats and preserving the mix of conditions. Scores refer only to offline games.

## Delayed cameras

[Scaled Squint](../squint/scaled.json) uses 8,192 games and 1,331,164 labels. Its training split contains 831,290 labels. On 166,232 test labels, geometric overlap reached 61.13% versus 36.39% for coasting. This measures where an unobstructed prediction would cross the visible circle. A duel also includes obstructions and the other player's response.

The larger controller played 384 fresh starts across eight camera conditions against Blend, Apex, Duelist and Echo. The four opponents need not react differently in every condition. All four controllers used the same 1,500-tick cap. Compared with Northstar, Squint gained **13.35 percentage points** [10.61, 16.08]. Turning off both contact adjustments cost 1.11 points [−1.63, 3.71].

| Controller | Wins | Losses | Draws | Score |
| --- | ---: | ---: | ---: | ---: |
| Northstar | 527 | 174 | 67 | 72.98% |
| Coast | 519 | 191 | 58 | 71.35% |
| Pure | 647 | 106 | 15 | 85.22% |
| Squint | 657 | 99 | 12 | 86.33% |

A second comparison deliberately reused the [smaller model's challenge](../squint/challenge.json), with the same 120 starts against four different steering configurations. All 240 Northstar outcomes repeated. Scaled Squint won 171, lost 64 and drew 5, a gain of 5.63 points [0.21, 11.04] over Northstar and just 0.42 [−5.42, 6.46] over the small network. In the subset with burst loss, it fell 19.79 points behind Northstar [−34.38, −4.17]. The small subgroups are exploratory. This is a reason to test a fallback independently.

## Full-rate duels

Two further panels used eight opponents and four conditions, with separate starting positions per matchup. All four actors in a panel reused the same starts. Each panel had separate seeds.

* [Robust Intercept](../intercept/robust.json) won 749, lost 107 and drew 168. Original Intercept won 749, lost 108 and drew 167. The [4,096-game comparison](../intercept/robust-test.json) found a difference of **+0.05 points** [−2.59, 2.64]. On the four rivals excluded from training it was −1.17 [−4.69, 2.34]. Keep the original network.
* [Contact's 8,192-game repeat](../contact/repeat.json) used the original pilot fit. Intercept scored 81.69%, fixed Shelter 82.98%, Contact 81.93% and greedy Contact 81.67%. The fixed controller gained 1.29 points [−0.51, 3.13] and Contact gained 0.24 [−1.03, 1.61] over Intercept. The pilot's large apparent Shelter gain did not repeat convincingly.

## Reproduce

Run the [Intercept pilot and variant](../intercept/README.md) including the optional comparison, then the [Contact pilot](../contact/README.md). From `rikhil/` with NumPy and CPU PyTorch installed, run

```sh
node season7/contact/evaluate.js contact-replica runs/s7/contact-pilot-in.json runs/s7/contact-fit.json 1228200000 32
node season7/contact/evaluate.js contact-replica runs/s7/contact-replica-in.json
bash season7/squint/scale.sh
node season7/squint/challenge.js squint-full-challenge runs/s7/squint-full-in.json runs/s7/squint-full-fit.json
node season7/focus/archive.js
```

To check the published outcomes, network references and paired intervals without retraining, run `node --test test/focus.test.js`.
