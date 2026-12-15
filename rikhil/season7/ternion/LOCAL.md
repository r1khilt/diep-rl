# Ternion local experiment

These are local offline simulations. The [large panel definitions](scale.js) use separate starts. Local totals exclude larger runs, timing replays and tests. Each game uses a fresh [Lumen](../lumen/playable.js) instance with its original speed-five Spread Shot build. All three arms have identical stats.

## Local confirmation

Prefer fixed option 8 (Bearing). Across 480 matched games per arm its score improved by 12.50 percentage points over Lumen (paired 95% interval +10.10 to +14.90). Learned gained 6.88 points over Lumen (+4.27 to +9.58) and trailed Bearing by 5.63 points (3.33 to 7.92).

| Panel | Lumen W/D/L | Bearing W/D/L | Learned W/D/L |
|---|---|---|---|
| Counter | 27/116/49 | 27/160/5 | 30/132/30 |
| Transfer | 28/109/55 | 41/145/6 | 42/124/26 |
| Timing | 5/73/18 | 2/93/1 | 1/82/13 |
| Combined | 60/298/122 | 70/398/12 | 73/338/69 |

Bearing converted 104 of 122 baseline losses to draws and 14 to wins. It also gave up 29 of 60 baseline wins, including two new losses. Timing produced fewer wins with both corrections. Neither correction activated in the 138 control cases. Gate uses class 8 in place of missing roster entry 7. The interrupted control prefix was discarded and replayed, so the ledger includes only completed panels.

The study records 3,393 games and 4,341,528 ticks. Six rounds over 6,722 delivered frames gave [median CPU costs](cost.json) of 368.3 µs/frame for Lumen, 387.1 for Bearing and 383.0 for Learned. The three local tests passed, covering replay, schedules and camera access.

## When only the candidate is delayed

Each of the eight transfer opponents also played three fresh starts in both seats on two settings. The opponent receives all frames. The candidate either misses 20% of frames and has four ticks of input delay, or receives the soloBurst feed. The first setting matches the handicap in the [Bearing](http://127.0.0.1:8090/play/bearing/) and [Ternion Learned](http://127.0.0.1:8090/play/ternion/) rooms. The human gets the durable speed-two build. The bot keeps its speed-five build.

In this separate [288-game check](http://127.0.0.1:8765/studies.html?study=ternionroom), Bearing won one, drew 64 and lost 31. Lumen won two, drew 59 and lost 35. The +1.56 point difference has a paired 95% interval of −3.13 to +6.77 points. Learned won one, drew 60 and lost 35. The earlier gain under a shared handicap does not establish a gain here.

From `rikhil/`, run `node season7/ternion/repeat.js report room` to inspect these games. Use `S4_MAX_WORKERS=1 node season7/ternion/repeat.js run room` in a clean checkout to replay them. The local study ledger above excludes these 288 additional games.

## Runtime

* **Lumen** retains the original policy. The zero-action wrapper logs diagnostic features and returns the original commands.
* **Bearing** corresponds to fixed option 8. It uses [command history](bearing.js) to estimate how long it takes for a new fan group to reflect a change of bearing. It changes aim only.
* **Learned** uses the frozen [relative-value model](local.json) and [selector](decision.js). At an eligible firing frame, choose a tactic for at least 276 source ticks. Hold it through missed observations. Reconsider on the next eligible visible firing frame. A selected pressure pulse ends after 76 ticks, leaving movement with Lumen until the next decision.

[The gate](index.js) reuses Knot's visible speed estimate. It latches only after recognizing a Spread Shot fan with three or more consistent votes and estimated speed at most 2.35. It also requires an observed camera interval other than one tick and an interval other than two ticks. The full-rate and steady two-tick paths therefore never activate. Once inside the gate, a correction still requires a visible body and a firing command. Changing geometries or long gaps can affect recognition. No controller observes an opponent label, opponent build, match seed, seat, delivery profile, time remaining, health of the other player or unobserved positions.

To estimate latency, reconstruct the pointer's location when each previous command was issued. A newly visible friendly pair or center circle votes for earlier commands consistent with its angle. Split each vote across plausible commands using a Gaussian angular error kernel. A longer current frame interval broadens the kernel. The histogram covers 2–16 ticks and decays with each accepted observation. Blend the result with three prior votes from the existing lag filter. Kittiwake scores bearings that cover the likely releases, including pairs centered on a common angle. Option 8 gives more weight to the most likely delays and uses 22% of flight time for target velocity projection. Option 7 uses the broader delay distribution and 58% of flight time. Both compensate for own movement during command travel.

## Development chronology

1. The first probe played 48 games against the eight Auriga slow mirror opponents on jitter, loss and burst feeds. Lumen won eight and lost 12 with 28 draws.
2. A 336-game [movement screen](screen.json) compared six risk-weighted steering alternatives to Lumen. Candidate movement considered nine possible commands and penalized the worst predicted crossing along two possible delay paths for each incoming track. Aggressive closing scored 8 wins, 8 draws and 32 losses versus Lumen's 5, 30 and 13. Wide retreat lost 43. No unconditional replacement was supported.
3. The [second screen](extra.json) used 240 games on fresh starts. Lumen scored 5/28/15, fixed option 8 scored 9/37/2, and option 7 scored 6/37/5 in win/draw/loss order. Combining bearing correction with continuous orbit scored 3/33/12. Another directional push scored 5/20/23. These are selection results.
4. On 240 separate seat-specific [training cases](train.json), rotate the decision index from zero to four. Sometimes apply one exploratory action in the immediately preceding window, then compare four actions from the same decision. Replay the full duel from spawn and check identical decision times and camera features at the branch. After the selected window revert to Lumen. Fifteen trajectories ended or failed to reach the assigned decision, leaving 225 matched points. The training count is 915 games including the 15 unbranched runs.

## Fitting persistent actions

Code 0 keeps Lumen. Codes 8 and 7 are the two aim corrections. Code 12 is a brief pressure pulse. The 17 inputs include own health and recent damage, observed opponent speed, relative range, own movement, distances from center, vertical alignment, incoming track counts and imbalance, last choice, frame cadence and latency confidence. The estimator uses observed history and has no access to future labels at inference.

[Training](fit.js) starts with a terminal reward of half the signed result, minus 0.19 for a loss, plus 0.035 times the last observed own health fraction. Subtract the hold reward for each alternative. Two fitted iterations add 0.76 times the difference in estimated continuation improvement at the next decision states, with improvements clipped to [0, 0.22] and no continuation for terminal states. Continuation estimates use five folds grouped by start. The model is a bootstrap ensemble of 72 depth-three trees with whole two-seat starts resampled together. The three outputs represent estimated improvements over holding.

An outer five-fold comparison leaves each repetition out of fitting and selects a preference margin for fixed option 8. The chosen zero margin recorded 33/150/42 across the 225 reached decisions, versus 32/142/51 for holding and 31/150/44 for option 8. This compares one intervention per game from matched prefixes. Subsequent full-game checks test the effect of repeatedly choosing actions. The single-intervention result participated in tuning.

## Confirmation and uncertainty

* **Counter** uses the original eight durable mirrors on jitter, loss and burst with four fresh starts per cell and both seats.
* **Transfer** uses eight new policies varying movement, speed, regeneration, pressure and aim on the same feeds.
* **Timing** uses the original eight on short and uneven feeds held out of fitting, with three starts per cell and both seats.
* **Gate** uses faster mirrors, ordinary nonmirror opponents and all three irregular training feeds. **Stable** tests slow mirrors on regular delivery and steady two-tick feeds.

Every duel ends at elimination or 1,500 ticks. Wins score one and draws half. The [report](report.json) uses paired bootstrap samples within opponent and delivery cell, resampling both seats together over 4,000 replicates. Intervals describe the chosen panels. They exclude model-selection uncertainty and do not measure transfer to public games. The combined estimate weights each case equally across Counter, Transfer and Timing. The gate controls are separate. Rows in conversion grids index reference win, draw, loss, and columns use the same order for the candidate.

## Reproduction

From rikhil/ run `sh season7/ternion/local.sh`. This rebuilds local records in place on a single CPU worker. Study seeds are in 1797900000–1797949999, timing uses 1797980000 onward, and training and report resampling use 1797990000–1797992000. For a fresh Lumen pilot at arena side s, use `createTernion({fixed:8},s,pilot)` from index.js or `createLearned(model,s,pilot)` from decision.js. Load the model from local.json. The [ledger](ledger.json) reports actual simulated games and ticks.
