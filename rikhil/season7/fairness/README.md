# How strong are the benchmarks?

**Changing only the opponent controller cut Cross's score from 100% to 55%.** In the sibling simulator, Cross won 40 of 40 fresh starts against the default scripted Spread Shot. On the same starts, replacing that opponent's decisions with Cross gave 22 wins and 18 losses. The paired difference was −45 percentage points, with a 95% bootstrap interval from −60 to −30. The native script scores measure success against this particular family of bots. They offer limited evidence about performance against strong camera policies.

## Native script controls

[The diagnostic](native.js) instruments a temporary in-memory copy of the sibling evaluator. The normal script still runs at every decision. In the paired control, a camera controller supplies seat one's queued action after that script has run. The intervention changes no equipped stats, position, delay, arena, initial aim noise or dodge setting. Later random draws can diverge once the actions diverge. We used seed 842000000 through 842000039, a 2,250-tick limit and the default two-tick queue. These games keep Cross in seat zero to isolate the script substitution. The separate camera round robin swaps seats.

A second probe played three fresh starts per native class and build, 177 games across 32 classes and 59 loadouts. Cross finished 170–3–4 in wins, losses and draws. This is a pooled count. The headline native panel weights classes equally.

- All games started at full health with level 45, 33 allocated points, the expected camera zoom, and zero explicit handicap. Every scripted opponent moved. The script's maximum skill still randomizes aim noise and enables its dodge logic probabilistically. The dodge flag was set in 129 of 177 games.
- A Necromancer issued 238 fire commands over six games but created only one projectile across those games. It produced none in five games. That class must collect squares to build its swarm. Its opening is a weak test of an established swarm. Low projectile counts are expected from melee tanks.
- We tracked projectile ownership through turrets and minions, including shots with a lost team label. In a diagnostic subset of 30 games against Hybrid, Overlord, Manager, Overtrapper and Factory, 16 scripted opponents took damage from their own projectiles, totaling 683.865 HP. Clearing both transient camera deletion flags at spawn eliminated that self-damage in these replays. Cross's 28–0–2 became 30–0–0. These counts provide no evidence that this bug explains the high win rate in this sample.
- The scripted schedule assigns separate seed ranges to classes and builds. All 177 initial tuples of public map side and rounded own grid coordinates were unique. A lookup table built after seeing the schedule could recognize each repeated start. Repeating all 59 loadouts on the same three seeds gave exactly three such tuples. We found no evidence the current policies use a lookup. Use new seed blocks for confirmation after selecting a model.

[The compact record](confirmation.json) stores counts by class and all paired outcomes. A passive probe test checks the full instrumented trace against the uninstrumented evaluator. These checks supplement the [earlier audit](../audit/README.md) of PPO timing, loadouts and role reversal.

## Primary camera checks

The simulator's own score and health are fields available through upstream camera and health updates. The JavaScript camera passes the score before wire float rounding, and rounds own health to the nearest percent. Blocking score reads left all 1,440 sampled actions from the 16 contenders unchanged. A separate three-tick delay test changed both values between captures and checked that an actor's frame contained the earlier values. Three frames from each of 48 legal tank classes passed zoom, health, score, screen coordinate and stat checks. These are sampled checks of the local protocol. They cannot establish parity with a live server or exclude every exploit.

## Optional camera round robin

[The benchmark](benchmark.js) reuses the [Phase native adapter](../phase/native.js). In the stock adapter, some classes consume extra random draws during setup. With seed 844000000, swapping Kestrel and Snare moved the second spawn by 762.885 world units. In this benchmark, each seat gets an isolated random stream during initialization. Both placements then match exactly on this check. The sibling's spawn algorithm and gameplay code are retained. The two settings use the same isolated setup. The native setting retains the original camera flags. The settled sensitivity clears the transient deletion flag in both slots.

Every unordered pair plays both seats on the same randomly sampled starts. The evaluator rejects mismatched starts or equipment, unequal decision counts, unexpected cadence and unsupported alternate inputs. Both controllers receive their own rounded cameras every two ticks. Both commands go through the sibling's native two-tick delay. Class-specific gameplay and later random outcomes can differ. The raw score and matched intervals keep both seats and all opponents together when resampling a start. A win earns one point and a draw half. The comparison with Kestrel uses the common opponents only.

The 16-player set contains eight Spread Shot, four Overlord, two Factory, one Auto Trapper and one Skimmer. Citadel uses its saved non-repel controller. The comparison also reports a sensitivity giving each represented opponent class equal weight. A sole representative never plays itself, so the set of opposing classes can differ between players. The eight-player option uses Kestrel, Cross, Snow, Oracle, Forge, Bastion, Snare and Gale. Every saved run includes the actual policies.

The initial 16-player smoke check passed all 240 games over 209,186 ticks on **one shared start**. One start provides no estimate of between-start variability. Treat that run strictly as a pipeline check.

## Reproduce from rikhil/

The native probes require the adjacent sibling simulator. The primary camera tests and saved result checks run without it. All commands below use at most two workers. The 24-start panels each play 5,760 games. Reuse the seed for paired settings, then change to a disjoint 100,000-seed block for independent confirmation.

```sh
S4_MAX_WORKERS=2 node --test test/fairness.test.js
node season7/fairness/setup.js
node season7/fairness/panel.js --check
S4_MAX_WORKERS=2 node season7/fairness/benchmark.js fairness-smoke 845000000 1 16 2250 native
S4_MAX_WORKERS=2 node season7/fairness/benchmark.js fairness-crest 846000000 24 16 2250 native
S4_MAX_WORKERS=2 node season7/fairness/benchmark.js fairness-settled 846000000 24 16 2250 settled
node season7/fairness/compare.js runs/s7/fairness-crest.json runs/s7/fairness-settled.json fairness-contrast
```

## Matched 16-player comparison

We completed the two 5,760-game panels above. Every player has 720 games per setting. Kestrel scored 70.42% in the original setting and 68.54% after clearing the temporary flag. Atlas improved from 22.78% to 32.15% (+9.38 percentage points, paired 95% interval +5.28 to +13.26). Maple improved from 28.47% to 35.97%. The relative strength of Overlord is sensitive to this setup. Neither setting establishes live-game equivalence.

Kestrel and Pulse had identical outcomes and durations in all 672 common-opponent games per setting. A [trace audit](../pulse/native.js) replays 90 games in the original setting. In 22,557 decisions the exported Pulse model changed zero commands. The network selected an aim correction in 5,711 frames with a recognized target, including frames holding a previous choice. The timing guard rejected every one. The two-tick cadence sets the pilot's delay indicator, so this tie provides no evidence for a learned advantage. The guard remains intact in the published Pulse model.

The [dashboard](../../dashboard/series7.html#validation) reports both settings with a matched interval for their difference. [The data](../../dashboard/s7-checks.json) contain results from the first named player's perspective for each pair, in shared start order and then seat order. Replay the 90-game diagnostic and export the combined evidence after generating both tournaments and the [timing comparison](../transfer/latency/README.md).

```sh
node season7/pulse/native.js
node season7/fairness/evidence.js
node --test test/checks.test.js
```
