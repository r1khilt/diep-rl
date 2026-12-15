# Adversarial league

[Open the three leaderboards](../../dashboard/population.html) from the local dashboard. The results describe simulated level-45 duels. A win earns 1, a draw 0.5, and a loss 0. Each matchup swaps seats and uses a 1,500-tick limit for evaluation. Opponent rosters and conditions differ across boards, so compare players within a board.

## What changed in cycle 1

We trained 36 agents in four groups over four generations. Nine generalists faced difficult opponents, peers and past champions. Nine agents concentrated on the incumbent and Tidal. Nine hunted weaknesses in the wider population. Nine specialized by tank class, including matches against another controller of their own class. Two of the nine starting families play Spread Shot, giving eight distinct classes in each group.

Four Overlords started with separate PPO checkpoints. Each agent proposed a new network with a fresh optimizer, 16 exploration games and three optimization passes per round. The other 32 agents used independent parameter searches on existing controllers. These are small trials that share controller code and starting weights. This is a test of an evolving league, with 36 short training lines.

Each generation used 936 games with a 640-tick cap.

| Stage | Games | Decision |
| --- | ---: | --- |
| PPO rollouts | 64 | Fit one update per neural agent from camera features and evaluator-side rewards. |
| Parent and proposal | 576 | Compare each on the same four starts in both seats. Retain the parent on ties. |
| Threat selection | 216 | Test each survivor on three shared starts in both seats. Fill one place per class before adding the next two highest scores. |
| Incumbent challenge | 80 | Face the top challenger and incumbent against all ten threats on fresh starts. Keep every training leader in the archive. |

The next generation samples from the evolving threats and earlier leaders. The final training leader in cycle 1 was Tidal. Because Tidal already has its own row, the highest ranked distinct candidate, Class-Tidal, entered evaluation as Challenger. Fifty-one of 144 proposals replaced their parents. Training comparisons are noisy with so few games. A replacement on these games earns a training slot only.

## Three scoreboards

| Board | Opponents | Starts per setting | Settings | Games per entrant |
| --- | ---: | ---: | ---: | ---: |
| Historical | 19 | 8 | 5 | 1,520 |
| Evolving | 8 | 5 | 5 | 400 |
| Blind | 6 | 6 | 3 | 216 |

The [historical outcomes](history.json) preserve the December 14 comparison for Tempo, Pulse and Tidal. The [opening roster](../recipes/elite.json) excludes Tempo as an opponent. Its first eight starts per mode begin at 63,710,000 with 10,000 between modes. A digest checks the roster, schedule and three reference models before reuse. Use the replay option to simulate all rows. The original panel overrepresents Overlords and includes development opponents.

The evolving board takes the top nonentrant for each of the eight classes from the final threat ranking. The same lines from the start of the cycle face all four entrants on identical starts. The strength estimate compares these two pools from the opponents' perspective against the three fixed reference bots only. It excludes the new challenger. The reference bots share mechanics with the population and Tidal was a direct training target.

The [blind evaluator](blind.js) draws tactics only after freezing the training state and registering both the players and the schedule. The six opponents switch between two controllers with identical legal builds using elapsed camera time and health. Switching parameters come from a new random salt. The underlying controllers share code with earlier experiments, so these are new combinations and conditions, not six wholly independent game engines. A smoke test used a different draw and unrelated seed. Cycle 1's [retired draw](cycle1-draw.json) is now public and should be used only for reproduction.

- Crowded uses a 5,200-unit arena with 65 shapes and a one-tick input delay.
- Slow uses a 3,650-unit arena with three ticks of input delay and two ticks of view delay.
- Gust uses a 4,350-unit arena with jitter, altered movement and reload speeds.

None of these games use the project's separate reserved final. The training runner uses the prior population, the proposed lineup and its separate promotion check. It never consumes the historical, evolving or blind scoreboard results or retired draws.

## Selecting opponents for the next cycle

The first evolving pool scored 34.92% against the three reference bots, compared with 34.79% for its founders. The difference was inconclusive. A second selection stage gave the incumbent of each class a chance to defend its slot. It considered 62 distinct policies from the final and original populations, excluding the four entrants. Each faced Tidal, Pioneer and Orbit on five starts in both seats. Ties favor the existing opponent. The [locked selection](cycle1-lineup.json) fixes the lineup before confirmation against Tempo, Pulse and Tidal on 20 fresh starts in both seats. Identical entries reuse the same outcomes. Selection and confirmation share Tidal. The test measures changes across new starts and a partly different opponent pool.

The dashboard reports this check separately. Four proposed changes reduced the field’s score from 34.95% to 32.08% on the confirmation panel. The paired change was −2.86 points (95% interval −4.22 to −1.61). We retained the first eight opponents. After seeing this regression we added a promotion rule for future cycles. The proposed group must have a positive lower bound on the paired 95% interval to enter training. This confirmation is a development gate. It is separate from the blind evaluation. A pilot comparison cannot establish the absence of overfitting. Each 95% interval uses 4,000 bootstrap samples of starts within settings, keeping both seats, all opponents and repeated test players together. These intervals condition on the trained models and the draws.

## Run and verify

Use Node 26.5 or later with the [local simulator installed](../../README.md#setup). Run from `rikhil/`. Verification consumes committed files only.

```sh
node --test test/population.test.js
node season7/population/verify.js
npm run dashboard
```

To advance the archived population by one bounded cycle with eight generations, use the following command. Arguments are first cycle, generations per cycle and number of cycles. The runner defaults to five local simulation workers. It writes a new set of files under `runs/s7/pop-cycle2*` and leaves the published dashboard intact. It does not provision cloud resources. Each subsequent cycle uses the previous checkpoint and screened lineup. Existing cycle tags are protected against accidental reuse.

```sh
node season7/population/run.js 2 8 1
```

Cycle 1 starts at 1,800,000,000. Each cycle advances by 1,000,000. Training uses at most 50 blocks of 10,000. Evaluation starts at offset 600,000, selection at 700,000, confirmation at 750,000 and the independent blind schedule at 800,000. The historical board alone reuses starts across cycles.

To replay the retired cycle 1 draws and frozen actors under a fresh local tag, use the following commands. The resume flag uses the existing draw. A changed manifest, altered draw, or duplicate output fails validation.

```sh
mkdir -p runs/s7
cp season7/population/cycle1.json runs/s7/pop-replay1.json
cp season7/population/cycle1-draw.json runs/s7/pop-replay1-draw.json
node season7/population/freeze.js replay1
node season7/population/boards.js replay1 replay
node season7/population/blind.js replay1 resume
node season7/population/report.js replay1 runs/s7/pop-replay1-report.json
node season7/population/qualify.js replay1
node season7/population/confirm.js replay1 runs/s7/pop-replay1-selection.json
```

The [training checkpoint](cycle1.json) includes the original and surviving policies, leader history, threat pool, the parent and proposal scores and a SHA-256 digest. To train again from scratch, use `node season7/population/train.js rerun1 1 4`. Runtime and architecture can affect exact training trajectories. The dashboard's downloadable JSON stores each outcome in setting, opponent, start, seat order with values 1, 0 and −1 for a win, draw and loss.
