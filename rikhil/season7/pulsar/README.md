# Pulsar tests closing the distance in Spread Shot mirrors

Strand's speed-two build often survives the full minute without a decisive result. Pulsar tries to approach when its own visible fan is likely to absorb incoming shots. The policy receives only rounded camera frames and map size. It looks for a fast Spread Shot signature, tracks visible disks across successive frames and looks ahead 30 ticks. A projected crossing reduces estimated risk only after the crossing. Each friendly disk can only account for its estimated remaining strength. This is a heuristic and does not read projectile health or collision events.

Guard and Nudge differ in their willingness to deviate from the pilot. Uncovered removes the projected crossings from Guard. Bare removes them from Nudge. The action can change movement only. A recent hit, low health or a missing rival disables the approach.

[In 96 games per pilot](http://127.0.0.1:8765/studies.html?study=pulsarharder), Guard won 15, lost one and drew 80. Strand won seven, lost one and drew 88. Uncovered and Nudge matched Strand's counts. Eleven Strand draws became Guard wins and three Strand wins became draws. The net gain was 4.17 percentage points with a paired 95% interval of [1.56, 7.29]. This comparison used four starts per rival and setting and followed earlier screens. It is exploratory.

[Against ten other evolving mirrors](http://127.0.0.1:8765/studies.html?study=pulsarother) Guard and Nudge both scored 79.17% versus 74.58% for Strand. Draws receive half credit. The [Argos late intervention](../argos/closing/README.md) tried a different approach and tied Lumen.

## Fresh starts against fast rivals

The [follow-up](http://127.0.0.1:8765/studies.html?study=pulsarconfirm) uses 14 paired starts per setting and opponent. Vortex and Haven 2 appeared in the smaller checks. Fast and Close are different controllers. The same three pilots played 560 games each with no additional changes between settings.

| Pilot | Wins | Draws | Losses | Score |
| --- | ---: | ---: | ---: | ---: |
| Strand | 89 | 439 | 32 | 55.09% |
| Guard | 170 | 372 | 18 | 63.57% |
| Nudge | 147 | 392 | 21 | 61.25% |

Guard's advantage over Strand was 8.48 percentage points, with a paired 95% interval of 6.79 to 10.27. Of the 439 Strand draws, Guard won 84 and lost one. Its score improved against each of the four opponents. Frame rate matters. On the three full-rate settings Guard won 17 of 336 and lost none, compared with nine wins and two losses for Strand. On the two half-rate settings Guard won 153 of 224 and lost 18. Strand won 80 and lost 30. Both players received the same timing in each test.

## Try it

Choose [Guard vs Five](http://127.0.0.1:8090/play/guardfast/) for a speed-five human against the speed-two bot. Guard needs a consistent estimate of at least 4.4 to engage. The original [Guard](http://127.0.0.1:8090/play/pulsarguard/) and [Nudge](http://127.0.0.1:8090/play/pulsar/) rooms give both sides speed two, so the approach normally stays off. Run from `rikhil/`. The local arena is optional.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/pulsar/recipe.js report early cover other harder old confirm
node --test --test-concurrency=1 test/pulsar.test.js
npm run duel -- 1792504052 Haven2 clean 0 60 PulsarGuard
npm run arena
```

Use `node season7/pulsar/recipe.js run early cover other harder old confirm` in a clean checkout to reconstruct these six panels.
