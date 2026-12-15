# Atlas league

The first three PPO agents each completed 1,500 updates of 128 games. Each starts with a different fixed pilot and learns corrections to movement and aim. The trainer samples both current and historical versions of itself. For outside opponents it mixes uniform draws with draws weighted by an exponentially smoothed loss measure. The [recipe](../recipes/atlas.json) includes the opponents and settings for all variants.

## First three learners

Each row compares the final checkpoint with its own starting pilot on identical games. The evaluation has 20 opponents, five conditions, six starts per condition and both seats, for 1,200 games per controller. The same starts are used across all opponents. Each win earns one point and a draw earns half. The 95% intervals resample starts within conditions and preserve repeated games on a common start. [The record](atlas-first.json) stores each outcome in opponent, condition, start and seat order.

| Run | Pilot | Learned | Change in percentage points | Paired 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Atlas 00 | 52.46% | 72.79% | +20.33 | +17.29 to +23.50 |
| Atlas 01 | 35.29% | 65.50% | +30.21 | +27.46 to +32.79 |
| Atlas 02 | 36.63% | 69.58% | +32.96 | +30.25 to +35.54 |

The [Atlas checkpoint](../../models/atlas.json) is run 00. All three policies improved on their starting pilots. This is a development comparison. It does not isolate the benefit of prioritization, and a higher gain from a weaker pilot need not produce a stronger finished bot.

## Reproduce from rikhil/

```sh
for i in 0 1 2
do
  S7_SECONDS=86400 node season7/train.js atlas0$i season7/recipes/atlas.json "$i"
done
node season7/atlas/evaluate.js prepare atlas-first 0 1 2
node season7/cross.js atlas-first runs/s7/atlas-first-in.json 525000000 6 1500
node season7/atlas/evaluate.js report atlas-first 0 1 2
```

The generous time limit allows slower machines to complete all updates. The evaluator rejects early stops and changed pilots. Numerical differences across CPU architectures can alter the training trajectory. To play the published policy directly, run `npm run duel -- 63009000 Kestrel arena 0 60 Atlas`.
