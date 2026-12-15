# Lee

Lee wraps Tidal's Spread Shot policy. It corrects the firing direction when friendly projectiles show a long delivery delay and the opposing camera contains an appropriate threat. Maple is an **Overlord**, while Orbit is an **Annihilator**. Lee handles each silhouette separately. The [selected model](local.json) preserves Tidal's build, movement and buttons.

## Diagnosis

The [initial Tidal replay](baseline.json) ran 160 games against Maple and Orbit, splitting starts evenly between centered and shape-rich layouts. Under clean delivery Tidal won 29, lost zero and drew three. With two ticks of input delay and two of view delay it won one, lost 23 and drew eight. With two further ticks of jitter and a target 20% loss rate in bursts, it won two and lost 30.

Spread Shot alternates between a center shot and five pairs of barrels at progressively wider angles. The [diagnostic](diagnose.js) used each visible center shot or symmetric pair near the muzzle to infer which group had just fired. A known transport delay was used only to line up that emission with the earlier command for scoring. The controller receives the delivered camera alone.

| Delivery | First visible release | Baseline group correct | Corrected group correct |
| --- | ---: | ---: | ---: |
| Clean | 2 | 592/596 | 592/596 |
| View delay 2 | 4 | 567/567 | 567/567 |
| Input and view delay 2 each | 6 | 11/548 | 537/548 |

The diagnostic uses three starts per rival, both seats, a 150-tick window and command times from tick 16 onward. The counts are visible emissions from the same games. They are correlated observations. The baseline column evaluates the underlying fan estimator. Later policy layers may change an individual command.

## Correction

* Detect outgoing friendly center shots and wing pairs near the muzzle. A pair's angular separation identifies the group. Each sighting votes for a phase within a 16-tick cycle. A center shot gets four votes because its group is unambiguous.
* For regularly delivered frames, wait at least 14 observed ticks and require the first center sighting to fall between ticks 5 and 9. A source-frame gap of four or more enables the variable-delay correction after a release sighting. The short-delay probe's ordered jitter can coalesce at most three frames. A long interruption from another cause can still trigger this heuristic.
* A hostile radius-14 triangle indicates a drone. Track it in world coordinates reconstructed from the delivered grid and screen offsets. Use the closest urgent threat, accounting for its projected closure. Predict its position under drag and continued pursuit. Return to aiming at the opposing body when there is no nearby threat.
* A hostile radius-33 circle indicates a large round. Lead the observed body through the delay and estimated flight time. The smaller Skimmer hub has its own controller. Both rules require a recent relevant sighting and a previously visible round opponent. Neither rule reads an opponent class or the game clock.
* Offset the chosen aim by the estimated pair angle. An optional side choice tries to cover a second drone. The selected swarm profile disables it. The variable-delay profile uses the same timing settings for both threats, with a different inherited own-motion correction. Lee can miss a shot when the first friendly volley is hidden, or when a later release is misidentified.

Two small development screens tried six corrections over 224 games including Tidal, then ten combined-delay variants over 240 games. Under fixed delay, the selected drone settings scored 87.5% on their eight Maple games. The default correction scored 100% on its eight Orbit games. Under jitter and burst loss the selected Deep profile won 16, lost none and drew eight. The development caps were 780 and 820 ticks. The final panels raised the cap to 1,500 ticks.

## Confirmation

The [paired check](paired.json) uses four starts per layout for each channel. Each seed includes both seats and both opponents for both policies. The columns report wins / losses / draws. A draw earns half a point. Intervals resample starts within each layout and channel, retaining the pairing of seats and opponents.

| Layout mix and channel | Tidal | Lee | Change in points, 95% interval |
| --- | ---: | ---: | ---: |
| Fixed, both opponents | 0 / 27 / 5 | 28 / 1 / 3 | +84.4 [78.1, 90.6] |
| Fixed, Maple | 0 / 12 / 4 | 13 / 0 / 3 | +78.1 [62.5, 93.8] |
| Fixed, Orbit | 0 / 15 / 1 | 15 / 1 / 0 | +90.6 [81.3, 100.0] |
| Combined, both opponents | 3 / 29 / 0 | 19 / 11 / 2 | +53.1 [40.6, 71.9] |
| Combined, Maple | 1 / 15 / 0 | 5 / 9 / 2 | +31.3 [12.5, 53.1] |
| Combined, Orbit | 2 / 14 / 0 | 14 / 2 / 0 | +75.0 [56.3, 93.8] |
| Clean | 29 / 0 / 3 | 29 / 0 / 3 | 0 |
| Short jitter | 25 / 1 / 6 | 25 / 1 / 6 | 0 |
| Two-tick view delay | 27 / 0 / 5 | 27 / 0 / 5 | 0 |

All 96 control pairs matched on outcome, length and both final health values. Short jitter uses one tick each way with one tick of jitter. Fixed uses two ticks each way. Combined adds two ticks of jitter, a 20% target loss rate and bursts of four. Combined delay against Maple remains the weak cell. Each channel has only eight distinct starts, so intervals are estimates for this particular panel.

The [held-out check](held.json) repeated both difficult channels against Stone, a different Annihilator, and Snow, a different Overlord. Under fixed delay Tidal scored 0/31/1 and Lee scored 25/5/2, up 79.7 points [70.3, 89.1]. Under combined delay Tidal scored 3/29/0 and Lee scored 18/12/2, up 50.0 points [42.2, 56.3]. The class difference persisted. Lee won 13 of 16 combined games against Stone but only five of 16 against Snow, with two draws.

## Overlord follow-up under jitter and burst loss

The [first screen](noisy/screen.json) played 192 Maple games at a 740-tick cap. The leader, Square, drew 12 of 16 games. A [second screen](noisy/selection.json) played 120 games on new starts at the full 1,500-tick cap. Advance won nine, lost four and drew seven against Maple, compared with four wins, 12 losses and four draws for Lee.

The separate [Advance candidate](noisy/candidate.json) changes only `lee.swarm.variable`. It aims for the next firing group using six ticks of delay, narrows the pair offset, tries to cover a second drone and moves toward a recently observed body if no drone is visible within 360 pixels. A frame gap of at least four ticks and a visible friendly release are still required. A dropped frame can hide an approaching drone, so rushing carries a risk. The original Lee stays frozen in `local.json`.

The [confirmation](noisy/confirmation.json) uses six fresh starts per layout, two seats per opponent and four Overlord variants. Snow, Atlas and Talon were absent from the two follow-up screens. These models share the underlying pilot and guidance parameters. Maple adds an option policy over Snow, so the four variants are related. The intervals quantify uncertainty across the 12 starts for this roster.

| Opponents | Lee | Advance | Change in points, 95% interval |
| --- | ---: | ---: | ---: |
| All four | 34 / 48 / 14 | 42 / 21 / 33 | +18.2 [7.8, 28.1] |
| Maple | 8 / 12 / 4 | 8 / 9 / 7 | +6.3 [−14.6, 25.0] |
| Snow, Atlas and Talon | 26 / 36 / 10 | 34 / 12 / 26 | +22.2 [11.8, 33.3] |

Advance picked up eight wins and 19 more timeout draws. Average game time increased from 38.3 to 45.6 seconds. Of the 33 draws, 23 occurred on the shape-rich layout. Maple alone shows an uncertain gain with the same number of wins. The group result supports testing Advance on a larger roster with more independent starts.

## Reproduction

Run from `rikhil/`. The regular test suite reads the checked-in screen results to verify the frozen model. Output paths below are relative to that directory. The input argument for each evaluation is a full model. To combine with another Tidal variant, copy the top-level `lee` field and retain the other pilot's settings.

```sh
export S4_MAX_WORKERS=2
node --test test/lee.test.js
node season7/lee/panel.js > season7/lee/baseline.json
node season7/lee/diagnose.js > season7/lee/diagnose.json
node season7/lee/screen.js > season7/lee/screen.json
node season7/lee/combined.js > season7/lee/combined.json
node season7/lee/lock.js > season7/lee/local.json
node season7/lee/evaluate.js > season7/lee/paired.json
node season7/lee/evaluate.js season7/lee/local.json 980200000 4 fixed,combined held > season7/lee/held.json
node season7/lee/noisy/screen.js > season7/lee/noisy/screen.json
node season7/lee/noisy/select.js > season7/lee/noisy/selection.json
node season7/lee/noisy/freeze.js > season7/lee/noisy/candidate.json
node season7/lee/noisy/confirm.js > season7/lee/noisy/confirmation.json
```

The evaluation accepts a policy file, starting seed, starts per layout, comma-separated channels, roster and comma-separated layouts. All checks use the primary simulator, ordered input and view queues, the standard loss simulator and no artificial server observations. Commands are skipped on a missing frame. Each result array iterates over channels, maps, starts, opponents and seats. The `transfer` roster includes four more opponents for larger confirmation runs. For example, on a dedicated 14-worker host the following command runs 6,144 games.

```sh
S4_MAX_WORKERS=14 node season7/lee/evaluate.js season7/lee/local.json 982500000 32 clean,short,fixed,combined transfer > runs/s7/lee-transfer.json
```
