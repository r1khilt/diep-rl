# Pulsar tests closing the distance in Spread Shot mirrors

Strand's speed-two build often survives the full minute without a decisive result. Pulsar tries to approach when its own visible fan is likely to absorb incoming shots. The policy receives only rounded camera frames and map size. It looks for a fast Spread Shot signature, tracks visible disks across successive frames and looks ahead 30 ticks. A projected crossing reduces estimated risk only after the crossing. Each friendly disk can only account for its estimated remaining strength. This is a heuristic and does not read projectile health or collision events.

Guard and Nudge differ in their willingness to deviate from the pilot. Uncovered removes the projected crossings from Guard. Bare removes them from Nudge. The action can change movement only. A recent hit, low health or a missing rival disables the approach.

[In 96 games per pilot](http://127.0.0.1:8765/studies.html?study=pulsarharder), Guard won 15, lost one and drew 80. Strand won seven, lost one and drew 88. Uncovered and Nudge matched Strand's counts. Eleven Strand draws became Guard wins and three Strand wins became draws. The net gain was 4.17 percentage points with a paired 95% interval of [1.56, 7.29]. This comparison used four starts per rival and setting and followed earlier screens. It is exploratory.

[Against ten other evolving mirrors](http://127.0.0.1:8765/studies.html?study=pulsarother) Guard and Nudge both scored 79.17% versus 74.58% for Strand. Draws receive half credit. The [Argos late intervention](../argos/closing/README.md) tried a different approach and tied Lumen.

## Try it

The [Guard](http://127.0.0.1:8090/play/pulsarguard/) and [Nudge](http://127.0.0.1:8090/play/pulsar/) rooms give both sides the same level-45 Spread Shot build. Run from `rikhil/`. The local arena is optional.

```sh
export S4_WORKERS=1 S4_MAX_WORKERS=1
node season7/pulsar/recipe.js report early cover other harder
node --test --test-concurrency=1 test/pulsar.test.js
npm run duel -- 1792504052 Haven2 clean 0 60 PulsarGuard
npm run arena
```

Use `node season7/pulsar/recipe.js run early cover other harder` in a clean checkout to reconstruct these four panels.
