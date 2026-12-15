# Garrison · which Factory to field

**[Scaled Formation](local.json) won 85 of 96 against Balanced Quay and
85 of 96 against Early Pincer.** Against a six-opponent field, Scaled
fell behind both. Bastion beat Scaled in 81 of 96, while Quay and Pincer
both edged past Bastion. Pick Scaled for Factory duels. For play against
other classes see the independent comparison below.

## Locked Factory challenge

The [plan](protocol.md) keeps direct duels separate from the field. Each
pair played both seats on 16 center starts at full rate, 16 open spread
starts and 16 large shape-rich spread starts. Both spread modes sampled
every second tick with two ticks of command delay. The 1,500-tick primary
comparison completed **2,016 games and 714,187 ticks**. Direct scores use
48 independent starts. The six outside opponents used 48 different shared
starts. Records give wins / losses / draws, with draws worth half a point.

| First Factory vs second | Standard | Open delayed | Large sampled | Points % [95% interval] |
| --- | ---: | ---: | ---: | ---: |
| Scaled vs Quay | 25/7/0 | 30/2/0 | 30/2/0 | 88.54 [82.29, 93.75] |
| Scaled vs Pincer | 25/7/0 | 30/2/0 | 30/2/0 | 88.54 [82.29, 93.75] |
| Quay vs Pincer | 16/16/0 | 16/16/0 | 16/16/0 | 50.00 [50.00, 50.00] |

Scaled saw exactly the same 96 results and durations against both rivals.
Quay and Pincer split every paired start in their direct comparison. This
explains the degenerate resampling interval. Pincer modifies Quay's opening
when it detects a round body. A Factory has a square body, so this matchup
gives little evidence about how useful the opening will be elsewhere.

| Opponent | Scaled | Balanced Quay | Early Pincer |
| --- | ---: | ---: | ---: |
| Aurora | 35/61/0 | 44/50/2 | 52/44/0 |
| Bastion | 15/81/0 | 48/47/1 | 49/47/0 |
| Northstar | 35/61/0 | 44/50/2 | 52/44/0 |
| Kestrel | 38/58/0 | 52/43/1 | 57/39/0 |
| Maple | 73/16/7 | 55/41/0 | 46/49/1 |
| Snare | 52/0/44 | 88/0/8 | 92/0/4 |
| **All** | **248/277/51** | **331/231/14** | **348/223/5** |
| **Points % [95% interval]** | **47.48 [41.93, 53.04]** | **58.68 [52.00, 65.19]** | **60.85 [54.34, 67.10]** |

Scaled minus Quay was −11.20 percentage points [−18.23, −3.99].
Pincer minus Quay was +2.17 [−3.30, +7.81]. Aurora and Northstar matched
on outcome, length and timeout in all 288 comparisons. After dropping
Aurora the changes were −11.35 [−17.81, −4.90] and +1.15 [−4.17, +6.56].
Kestrel matched Aurora on 195 of 288, including all 192 delayed games. The field weights related Spread
Shot policies heavily. Maple favored Scaled by 22.40 points over Quay.

## Independent Quay and Pincer follow-up

**Keep Balanced Quay as the simpler field default.** Pincer scored 2.5
more points in 1,920 games per player, a margin too small to settle the
ranking. This follow-up removed Northstar and kept the other five opponents.
Both seats on 64 new starts per mode produced 3,840 games and 1,290,062
ticks. The two fresh panels together account for 5,856 games and 2,004,249
ticks. All scores below use only the follow-up.

| Comparison | Quay | Pincer | Pincer minus Quay in points [95% interval] |
| --- | ---: | ---: | ---: |
| All five | 1124/769/27 | 1123/763/34 | +0.13 [−2.73, +3.05] |
| Aurora | 180/204/0 | 180/204/0 | 0.00 [−5.47, +5.73] |
| Bastion | 189/195/0 | 184/199/1 | −1.17 [−6.90, +4.43] |
| Kestrel | 211/173/0 | 197/187/0 | −3.65 [−8.85, +1.56] |
| Maple | 181/197/6 | 206/172/6 | +6.51 [+0.78, +12.50] |
| Snare | 363/0/21 | 356/1/27 | −1.04 [−2.86, +0.65] |
| Standard | 353/276/11 | 348/279/13 | −0.63 [−6.41, +4.92] |
| Open delayed | 369/259/12 | 386/240/14 | +2.81 [−1.64, +7.58] |
| Large sampled | 402/234/4 | 389/244/7 | −1.80 [−6.56, +2.89] |

Quay scored 59.24% [56.22, 62.24] and Pincer 59.38% [56.17, 62.60].
Against Aurora and Bastion together, the difference was −0.59 points
[−5.53, +4.43]. Aurora duplicated Bastion in 256/256 standard games and
Kestrel in 512/512 delayed games. A post-hoc check removing Aurora yielded
+0.16 [−2.38, +2.67]. Maple favored Pincer in this panel, reversing the
direction of the smaller initial comparison. No individual-opponent finding
justifies an automatic switch.

## Reconstructing the large Formation search

The [planned run](../formation/README.md) trained on the primary simulator
only. Starting from the twelve original configurations, [lineage.js](lineage.js)
rebuilds mutations, the 48 paired schedules, screen order, advancement,
72/28 combined scores, all 48 champions and the last elite pool. The 2,688
screen entries played 40 games each, and 616 second-round entries played
72 each. The checkpoint accounts for **151,872 games and 44,897,175 ticks**.
These entries include unchanged survivors. Training retained aggregate ranks,
so this checks their internal consistency and selection history. It cannot
independently verify individual training outcomes.

Six finalists played 384 games each on the training roster, totaling
2,304 games and 721,291 ticks. Champion scored 233/142/9 (61.85%) versus
Alt1's 233/144/7 (61.59%). The difference was only +0.26 points
[−4.43, +5.08] across 96 starts. Champion beat the initial aim-only
candidate by +15.10 [10.29, 20.18]. These exploratory comparisons reused
the data that selected Champion. The chosen 0/7/7/7/6/4/2/0 build retains
Citadel movement with tuned parameters, disables the alternate steering
algorithm, and uses the evolved cursor with visible-pattern overrides.
There was no component ablation isolating the cursor's effect.

## Archived paired evaluations against Citadel

The primary evaluation used 20 starts per mode, 1,500 ticks, 1,680 games
and 696,608 ticks. Standard and sampled use the center and large delayed
profiles above. Burst uses large spread, two ticks of delay each way,
two ticks of jitter and 20% target loss in bursts of four. The secondary
evaluation used **16 shared starts** in both ordinary and corrected
initialization modes, 2,250 ticks, 896 games and 466,418 ticks. The audit
checks identical physical starts across both policies, seats, rivals and
modes for each secondary seed. No new secondary simulations were run.

| Paired score | Citadel % [95% interval] | Scaled % [95% interval] | Change in points [95% interval] |
| --- | ---: | ---: | ---: |
| Primary, all | 57.92 [52.80, 62.92] | 71.37 [66.43, 76.37] | +13.45 [9.23, 17.74] |
| Primary, five held-out | 64.75 [60.58, 68.83] | 80.58 [77.00, 84.08] | +15.83 [11.08, 20.42] |
| Standard | 51.43 [45.00, 58.57] | 59.82 [53.39, 66.43] | +8.39 [1.25, 15.36] |
| Sampled | 47.68 [40.18, 55.36] | 60.71 [54.64, 67.14] | +13.04 [6.25, 21.25] |
| Burst | 74.64 [67.32, 81.25] | 93.57 [89.82, 96.43] | +18.93 [11.43, 26.61] |
| Secondary, all | 54.35 [46.99, 62.05] | 65.40 [59.26, 72.21] | +11.05 [5.13, 16.52] |
| Secondary, five held-out | 64.53 [57.03, 72.50] | 75.00 [70.47, 80.31] | +10.47 [5.00, 15.94] |
| Native | 55.13 [47.99, 62.50] | 63.84 [57.37, 70.76] | +8.71 [0.45, 16.74] |
| Settled | 53.57 [43.97, 63.84] | 66.96 [59.82, 74.55] | +13.39 [6.70, 20.09] |

Primary records changed from 477/344/19 to 570/211/59. Secondary records
changed from 241/202/5 to 279/141/28. The five held-out opponents are
Breach, Sparrow, Maple, Atlas and Snare. Kestrel was in training, and Pulse
matched it on every observed result, duration and timeout (240/240 primary,
128/128 secondary). Against Kestrel alone the increases of +7.50 [−0.83,
15.00] and +12.50 [−7.03, 31.25] remain uncertain. Scaled gave up points
against Snare on both simulators (−11.67 and −8.59) through more draws.
The secondary change from native to settled for Scaled was +3.13 points
[−3.35, +8.93]. This cannot establish a benefit from changing the flags.

All intervals use 4,000 percentile bootstrap replicates of complete starts.
Both seats, opponents, paired policies and all uses of each seed stay
together. Fresh comparisons resample within mode. The archived comparisons
reproduce the original pooled bootstrap across seeds. Holding the primary
mode mix fixed gives +13.45 [9.23, 17.68]. These are pointwise intervals for
fixed rosters, without adjustment for multiple comparisons. They describe
simulation uncertainty over starts only.

## Reproduction

Run from the project directory under `rikhil/`. The first two commands
need only the committed ledgers and normal primary dependencies.

```sh
node --test test/garrison.test.js
node season7/garrison/audit.js
node season7/garrison/challenge.js
cmp runs/s7/garrison-fresh.json season7/garrison/fresh.json
node season7/garrison/challenge.js --confirm
cmp runs/s7/garrison-confirm.json season7/garrison/confirm.json
```

The default audit reconstructs every reported summary. The two challenge
runs regenerate the fresh outcomes using up to three workers. The original
five local Formation files are optional. If available, verify their hashes,
rankings, models, schedules, per-game invariants and all archived intervals.

```sh
node season7/garrison/audit.js --pack > runs/s7/garrison-repacked.json
cmp runs/s7/garrison-repacked.json season7/garrison/ledger.json
```

[ledger.json](ledger.json) stores SHA-256 fingerprints, two ranked lists
per generation and selection and evaluation outcomes. Rank tuples contain
population index, wins, draws, timeouts, total ticks, twice Kestrel points
earned and the sum of signed durations. Stored rank order breaks numerical
ties. Regenerated continuous parameters tolerate absolute error below
1e−12 for platform math differences. Stored winning policies must match
exactly. Outcome triples are signed result, ticks and timeout bit, ordered
by [selection and evaluation schedules](ledger.js) or [fresh plan](challenge.js).
The archives contain no secondary source, state or coordinates.
