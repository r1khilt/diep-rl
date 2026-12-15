# Factory formation experiment

The goal is a Factory that can face an aggressive Spread Shot controller such as Kestrel while retaining performance against other camera pilots. A single-start native smoke test showed promise for Citadel. The fresh paired evaluations here measure sensitivity to starts, transport and spawn behavior.

## Controller

[Formation](index.js) starts from Citadel. It uses the legal Factory build, its public arena side, and the rounded entities, grid offsets and timing in its own camera. No alternate button, enemy class, hidden position, seed, simulator indicator or unrounded score enters the controller.

- [Movement](steer.js) projects eight choices using drag. It balances the baseline dodge, distance from the rival, the camera boundary, walls, tangential speed and cover from friendly minions. A minion earns cover credit if its projected position lies between the two projected bodies.
- [Aim](cursor.js) considers common cursor positions suggested by each minion. Its score includes expected turret alignment and whether the cursor distance will drive the minion forward, rotate it or send it backward. A velocity estimate and approximate firing phase come from visible minion tracks. The first sighting can occur after launch, especially under frame loss. A near-red spawn hazard never joins the friendly formation.
- Profiles can adjust these controls after seeing triangular drones or small rounds. Either intervention can be disabled. This permits comparisons against the original Citadel controller with a different legal allocation of stat points. The controller sends primary-click commands in all modes.

## Search

[Training](train.js) begins with 12 configurations and evolves build allocations, baseline movement, target selection and optional visible-pattern profiles. Two parents supply parameters, a mutation schedule reduces step sizes over generations and the stat mutation preserves 33 legal points. Candidates share paired starts in both seats. The top fifth, incumbent and strongest counter and field candidates advance to a second fresh panel. Elites advance using 72% second-round and 28% first-round fitness. Fitness combines overall points, points against Kestrel, points against the other opponents, the weaker simulator score, and a small signed completion-speed term. A primary-only run lacks the cross-simulator component and uses overall points for the missing side.

The training roster contains Kestrel, Bolt, Snow, Forge, Gale, Citadel and Ram. [Selection](select.js) plays up to six finalists on fresh starts against that roster only. [Evaluation](evaluate.js) then compares the locked model with Citadel. Kestrel is a recurring counter and reported separately. Breach, Sparrow, Maple, Atlas, Snare and Pulse are held out of training and selection. Some related pilots share components or builds. The panel measures transfer between these controllers, not independence between families.

## Match conditions

- Standard uses primary center placement and a fresh observation and command each tick.
- Sampled uses the primary shape-rich spread placement, two ticks of input delay and one sample every two ticks.
- Native uses the [isolated initialization](../fairness/README.md) with the sibling simulator's two-tick sampling and input queue. Settled repeats those starts after clearing both transient camera deletion flags. The first normal Factory minion can appear red under the default flags. The two results are reported separately.
- Burst uses the primary spread placement, two ticks of delay each way, jitter of up to two ticks and a 20% target loss rate in bursts of four observations. The [receiver](../transfer/stress.md) submits no command on a missing sample. Full cross-simulator runs need the adjacent sibling simulator checkout.

Final comparisons pair the same starts, opponent and seat. Points count a win as one and a draw as half. Resampling keeps all results under the same seed together, including native and settled replays. Intervals describe variability of the fixed panel under sampled starts. Small panels do not establish a league champion.

## Local results

The preview tried eight settings over two starts in each of three conditions against Kestrel, Bolt and Snow. Across 288 games, the aim-only variant won 15 of 36. Citadel won 9, lost 25 and drew 2. That preview informed candidate selection. Four generations with 12 candidates evaluated 992 training games. The final round played four distinct candidates over 60 games each. The selected candidate won 23, lost 36 and drew 1.

**The selected [local model](local.json) keeps Citadel's existing controls.** Its build moves the two body damage points and two health points into movement speed. The five movement points, seven each in reload, minion damage, minion health and minion speed, and zeroes elsewhere use all 33 points. Both experimental controls are disabled. This run supports a build change. It does not show that the new aim or steering is stronger.

The locked model then played 560 games including the Citadel comparison, with four new starts per condition, both seats and a 1,500-tick cap. Counts are wins / losses / draws. The last column gives the paired change in percentage points with a 95% resampling interval.

| Comparison | Citadel | Selected | Change in points |
| --- | ---: | ---: | ---: |
| Overall | 154 / 113 / 13 | 176 / 103 / 1 | +5.7 [1.4, 10.2] |
| Kestrel | 14 / 26 / 0 | 20 / 20 / 0 | +15.0 [2.4, 27.8] |
| Six held-out opponents | 140 / 87 / 13 | 156 / 83 / 1 | +4.2 [0.4, 8.8] |
| Five after excluding Pulse | 126 / 61 / 13 | 136 / 63 / 1 | +2.0 [−1.9, 7.6] |
| Standard | 24 / 30 / 2 | 29 / 27 / 0 | +7.1 [0.0, 12.5] |
| Sampled | 24 / 29 / 3 | 36 / 20 / 0 | +18.8 [13.4, 23.2] |
| Native | 33 / 20 / 3 | 37 / 18 / 1 | +5.4 [−1.8, 13.4] |
| Settled | 30 / 21 / 5 | 33 / 23 / 0 | +0.9 [−3.6, 7.1] |
| Burst | 43 / 13 / 0 | 41 / 15 / 0 | −3.6 [−7.1, 0.0] |

Pulse and Kestrel had identical results and game lengths on all 40 paired starts with either Factory build. Treating them as distinct opponents may exaggerate generalization. The five-opponent sensitivity removes both. Burst performance declined. The selected model beat Kestrel only once in eight standard games, compared with five wins in eight native games. There were only 16 independent seed values in the complete comparison because native and settled share four. Differences by mode are particularly uncertain.

A separate exploratory screen tried continuously turning away from the wall after a small-round sighting. Each of six running variants lost all 12 standard games against Kestrel on six fresh starts in both seats. The locked local model won one of the same 12 games. The optional `race` correction remains disabled.

## Reproduction

From `rikhil`, with the adjacent sibling simulator and normal dependencies available, run the local pilot.

```sh
export S4_MAX_WORKERS=2
node --test test/formation.test.js
node season7/formation/preview.js
node season7/formation/train.js formation-fit 880100000 4 12 7 10
node season7/formation/select.js formation-choice runs/s7/formation-fit.json 883000000 3
node season7/formation/evaluate.js formation-test runs/s7/formation-choice-best.json 885000000 4
node season7/formation/race-check.js
```

The seven training arguments are the run name, seed, generations, population, screening pairs, second-round pairs and an optional list of conditions. An optional eighth argument can name a starting model. One pair includes both seats. A checkpoint and a best model are written after each generation under `runs/s7`. Selection compares finalists on training rivals. Evaluation reads the chosen model and opens the separate opponent panel.

For a larger primary-only run, set the worker limit to the available capacity and use the same mode list for all three stages.

```sh
node season7/formation/train.js formation-scale 881000000 48 56 20 36 standard,sampled,burst
node season7/formation/select.js formation-scale-choice runs/s7/formation-scale.json 882000000 32 standard,sampled,burst
node season7/formation/evaluate.js formation-scale-test runs/s7/formation-scale-choice-best.json 884000000 20 standard,sampled,burst 1500
```

With the sibling checkout available, omit the mode lists for joint training or use the following follow-up for a locked candidate.

```sh
node season7/formation/evaluate.js formation-native runs/s7/formation-scale-choice-best.json 886000000 16 native,settled 2250
```
