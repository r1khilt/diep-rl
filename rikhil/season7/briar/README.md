# Briar compares learned tactics against a single aim correction

Play [Briar Track](http://127.0.0.1:8090/play/briartrack/) as Auto Trapper or [Briar](http://127.0.0.1:8090/play/briar/) as Tri-Trapper. Run `npm run arena` from `rikhil/` first. The controller stays on the same level-45 speed-two Spread Shot for the entire game.

## Which response worked best?

Track performed best across 20 additional Trapper pilots on three settings, with three new starting positions and both seats per setting. The settings were full-rate arena play, a two-tick camera with a two-tick input delay, and shared jitter. Each draw earns half a point.

| Policy | W / D / L | Score | Change from Strand in points | Median CPU µs per frame |
| --- | ---: | ---: | ---: | ---: |
| Strand | 335 / 6 / 19 | 93.89% | — | 45.30 |
| Track | 355 / 5 / 0 | 99.31% | +5.42 | 50.03 |
| Range | 349 / 11 / 0 | 98.47% | +4.58 | 52.29 |
| Monte | 350 / 1 / 9 | 97.36% | +3.47 | 53.28 |
| Rank | 349 / 1 / 10 | 97.08% | +3.19 | 53.76 |

Track's paired 95% interval versus Strand was +3.89 to +6.94 points when resampling starts, and +1.25 to +10.56 when resampling rivals. The latter interval for Rank included zero. Earlier tests had already exposed eight of the 20 additional pilots. Treat this as a development comparison. On four familiar pilots across 11 settings Track and Range both went 255 / 9 / 0 and Rank went 256 / 2 / 6. Against the other 44 classes, the learned controller and a fixed movement control reproduced Strand's full outcome records on all 528 games each. Timing replays used the same 3,365 frames over five passes and exclude simulator time.

## Policy and training

The detector waits for an opposing triangular object of camera radius 12. It tracks moving and stationary objects in grid coordinates. A visible rival, at least 40 elapsed ticks and a firing command are required before intervening. There are 11 choices, including keeping the pilot's action. A new decision is allowed every 96 ticks. Track changes aim alone using the estimated delay, movement and map extent. Range also steers. The policy receives no opponent name, build, true health of the opponent or transport metadata.

The [pilot collection](briarpilot-fit.json) uses 64 two-seat situations counted separately by seat. Each situation has one untouched trajectory and six exploratory continuations. Of 448 games with 1,638 decisions, only 11 groups changed the terminal result. The first actions within the exploratory set are distinct. Rank combines a value loss with soft Bradley–Terry preferences between pairs of those first actions. The comparison excludes the untouched trajectory because it uses a different continuation policy. Absolute value training includes it.

Monte, Retrace and Rank use entity attention with a residual connection and GRU memory. PlainRank and Flat use only the flat features. MemoryRank keeps the recurrent state and drops object attention. All six fits share the same camera data and use two initializations each. The JS implementation reproduces 588 Python probe vectors within 0.00001. The original 96-game panel had four learned policies with perfect scores. The additional pilots above separated them from the simpler control.

## Reproduce

Run from `rikhil/` with Node 26.5 and CPU PyTorch 2.15.0. The first three commands verify the shipped records and play a duel. The remaining commands collect the pilot data, refit the six models and rerun the panels in a clean checkout.

```sh
node season7/briar/archive.js verify briarpilot
node --test --test-concurrency=1 test/briar.test.js
npm run duel -- 2007801000 TriTrapper arena 0 60 BriarTrack
export S4_WORKERS=1 S4_MAX_WORKERS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node season7/briar/data.js run briarpilot
python3 -B season7/briar/learn.py briarpilot
node season7/briar/archive.js export briarpilot
node season7/briar/recipe.js run actions first varied compare widecheck safety
node season7/briar/recipe.js report actions first varied compare widecheck safety
node season7/briar/recipe.js cost
```

The same collection and fitting commands accept `briar`, `briarwide` and `briarfull`. Their maximum training sizes are 19,200, 76,800 and 41,600 games. The pilot results above use none of these larger collections.

## Larger training collection

The [three-replica models](briar-fit.json) use 19,200 complete games and 7,349,026 ticks from four shards. They contain 73,556 decisions. All 3,840 initial seat assignments branched, and 506 groups had more than one terminal outcome. The six architectures share those games. All 1,026 Python action-value probes agreed with JavaScript to within 0.000001.

On a [first transfer screen](mainscan.json) with eight unseen Trapper variants, three camera settings and both seats of three starts per cell, Rank and MemoryRank each won all 144 games. Strand won 124, drew 13 and lost seven. The fixed Range option and the feed-forward ranking model each won 142 and drew two. This schedule leaves too little separation to attribute a gain to entity attention. The larger panels in the recipe use more rivals, longer comparison schedules and one-sided delays.

```sh
node season7/briar/archive.js verify briar
node season7/briar/recipe.js report mainscan
node season6/play.js 2007891000 AutoTrapper arena 0 60 BriarScale
node season6/play.js 2007891000 AutoTrapper arena 0 60 BriarMemoryScale
```
