# Updraft

Updraft wraps frozen SextantGRU for two opponents in the 48-class simulator roster. It watches nearby paired rear releases. A narrow pair followed by a wider pair suggests Booster. Repeated narrow pairs at the expected cadence suggest Tri-Angle. A perpendicular pair veto helps exclude Fighter. The first detector fired against Fighter once in 368 negative probes, motivating the cadence check. The expanded audit includes the original starts and is a regression check.

The controller estimates turn rate from velocity and orbit, integrates a constant-turn trajectory, and iterates the projectile arrival time. Drift's lag filter and slot estimates handle staggered delivery. The movement controller applies lateral pressure and corner correction with optional prospective dodging. The frozen controller still advances every frame.

Run from rikhil with a recent Node supporting import.meta.main.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
mkdir -p runs/s7
for id in Booster TriAngle; do
  node season7/updraft/train.js train "$id" 0 8 10 5
  node season7/updraft/train.js select "$id" 0 24
done
node --test test/updraft.test.js
node season7/updraft/audit.js
node season7/updraft/evaluate.js evaluate 0 8
node season7/updraft/evaluate.js report 0
```

Each class uses eight generations of cross-entropy search with ten candidates plus the frozen pilot. The selection screen compares the pilot, mean of generation winners, last two winners, initial setting and three mean-policy ablations removing turn prediction, movement or dodge. Search and selection use the original and mutations 0–2. Validation pairs identical starts and seats across policies for the original and five unseen mutations 3–7, eight delivery conditions and eight starts each. The original tests new starts only. Mutations share a policy family, limiting generalization claims.

Use pilot.json's model as the first argument of createUpdraft(model, side, base) where base is an instantiated SextantGRU. Report transition matrices use loss, draw, win order with baseline rows and Updraft columns. The matched array follows schedule(0,8) and records both outcomes, both tick counts, changes and detected class.

## Results

Search, selection and paired validation used 5,440 games and 1,574,189 ticks. The separate audit recorded zero activations in 560 games (146,281 ticks).

| Target | Frozen wins / losses / draws | Updraft wins / losses / draws | Updraft wins by seat (384 each) |
|---|---|---|---|
| Booster | 706 / 62 / 0 | 765 / 3 / 0 | 383, 382 |
| Tri-Angle | 492 / 0 / 276 | 768 / 0 / 0 | 384, 384 |

Booster losses fell from 26 to 3 under burst, 4 to zero under sampled and 10 to zero under uneven. One prior win became a loss. Original Booster losses fell from 23 to one in 128 games. All 52 original Tri-Angle draws became wins. One Tri-Angle game was classified as Booster and still won. These are targeted simulator results. The negative audit checks activation only.
