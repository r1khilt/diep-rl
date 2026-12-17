# Penta Lab

This adapter runs the existing [DiepCustom server](https://github.com/abcxff/diepcustom) in memory. It can test how sensitive a policy is to different assumptions. No live game measurements are included. The browser server on port 8080 is separate.

## Setup

The saved dashboard and seven MP4s only need Python 3. Start the server from the repository root.

```sh
cd rikhil
python3 -m http.server 8765 --bind 127.0.0.1 --directory dashboard
```

Open [Penta Lab](http://127.0.0.1:8765/) for the synchronized route replay, matchup matrix and film room. The dashboard reads saved results and starts no training jobs. Run the remaining commands from `rikhil/`.

For training, use Node 26.5.0 for the Series 07 experiments and run `./setup.sh` in this directory. This downloads [the exact upstream revision](https://github.com/abcxff/diepcustom/tree/fabf3af46b18d203a2eed724e699b5bf9b3447e1), installs its locked dependencies and runs the tests. The nested checkout stays outside the parent Git history. Temporary run logs and intermediate encodings stay local. The published checkpoints, data and MP4s are included.

## Series 07 · Open-class 1v1

**[Choose a local opponent](http://127.0.0.1:8090/bots/)** after starting `npm run arena`. Search by name or tactic, press the arrow keys to switch opponents and press Enter to open a room. Quick play keeps Haven 2 as the default.

### Start with these matchups

| Play locally | What it tests | Simulator evidence |
| --- | --- | --- |
| [Corvus](http://127.0.0.1:8090/play/corvus/) | Play Penta Shot against Juno with a new movement response | [135 wins, 2 draws and 55 losses against Tempo](season7/corvus/README.md). Juno won 95 on the same 192 games. |
| [Juno](http://127.0.0.1:8090/play/juno/) | General play with a speed-two Spread Shot | [3,608 wins, 130 draws and 102 losses](season7/juno/README.md) against the 48 stock classes at full rate. |
| [Azimuth Linear](http://127.0.0.1:8090/play/azimuthlinear/) | A faster build in a full-rate mirror | [86 wins in 96 long games against Press](season7/azimuth/README.md). Press led on the evolving mirror roster. |
| [Parhelion](http://127.0.0.1:8090/play/parhelion/) | A speed-seven pilot with delayed controls | [70.63% versus Linear's 31.56%](season7/parhelion/README.md) in a second simulator with alternate frames. Press scored 85.00%. |
| [Vesper Core](http://127.0.0.1:8090/play/vespercore/) | Auto Trapper against a learned late-game response | [5,308 training duels](season7/vesper/README.md). Core beat Juno Linear on two withheld Auto Trappers in the first retest. |
| [Eddyline Juno](http://127.0.0.1:8090/play/eddylinejuno/) | Factory against a learned interception maneuver | [Five extra wins in 420 games](season7/caldera/README.md). The difference is uncertain. |

These scores give a draw half credit. The schedules differ, so compare pilots on the same row. The local rooms apply any listed handicap to the bot only.

### Earlier experiments

- [Bearing](http://127.0.0.1:8090/play/bearing/) and [Ternion Learned](http://127.0.0.1:8090/play/ternion/) face your speed-two Spread Shot while missing 20% of their camera frames. With irregular delivery for both sides, Bearing scored 56.04%, Ternion Learned 50.42% and Lumen 43.54% over [480 games each](season7/ternion/LOCAL.md). When [only the bot missed frames](http://127.0.0.1:8765/studies.html?study=ternionroom), Bearing managed one win in 96 games and 64 draws.
- [Strand](http://127.0.0.1:8090/play/strand/) led Auriga 95.65% to 94.04% across [48 fixed opponents with uneven delivery](http://127.0.0.1:8765/studies.html?study=aurigagaps). The [full-rate gap](http://127.0.0.1:8765/studies.html?study=aurigaregular) was just 0.19 points. These scores count a draw as half a win.
- [Guard vs Five](http://127.0.0.1:8090/play/guardfast/) gives you the faster build that triggers Guard's approach. On [560 fresh games per policy](http://127.0.0.1:8765/studies.html?study=pulsarconfirm), Guard earned 170 wins with 18 losses versus Strand's 89 wins and 32 losses. The increase came mostly on half-rate cameras. [Pulsar Guard](http://127.0.0.1:8090/play/pulsarguard/) keeps the original equal-build room.
- [Quasar](http://127.0.0.1:8090/play/quasar/) learns when to change Strand's tactics. Two recurrent networks with object attention choose one of eleven actions. Try [Quasar vs Five](http://127.0.0.1:8090/play/quasarfast/) and [fixed Press](http://127.0.0.1:8090/play/quasarpress/) with the same player build. The [first six-model screen](season7/quasar/README.md) is exploratory.
- [Vega Wide 8](http://127.0.0.1:8090/play/vegawide8/) plays with 320 ms of added input delay and half-rate camera delivery. On that setting against 48 evolving opponents, Vega Wide scored 52.34%, Shield 42.71% and Lumen 10.94%. At full speed Shield led Vega Wide. [Compare all three settings](season7/orion/README.md).
- [Lyra](season7/lyra/README.md) trained six decision models on the same 22,752 simulated games at the larger scale. Attention and a GRU raised the score over Lumen from 87.24% to 91.93% on familiar classes. A fixed blend reached 92.97% and held up better on unfamiliar classes. Try [Lyra](http://127.0.0.1:8090/play/lyra/) and [Lyra Blend](http://127.0.0.1:8090/play/lyrablend/) with identical bot handicaps.
- [Strand against five Spread Shot rivals](http://127.0.0.1:8765/studies.html?study=strandmirrors) lost 191 of 1,680 games, compared with 369 for Vortex. It won just one more game. Over [48 evolving opponents](http://127.0.0.1:8765/studies.html?study=strandother) the scores were 89.55% and 89.41%.
- [Argos](season7/argos/README.md) tried to turn draws into wins. Its 125 wins and 13 losses versus Lumen's 115 and 11 came from a large improvement against one opponent. The overall advantage remains uncertain. [Inspect the six matchups](http://127.0.0.1:8765/studies.html?study=argos).
- [Shield 8 and Solis 8](http://127.0.0.1:8090/) use the same two-tick camera and eight-tick input delay as Lumen 8. Across [three other delayed feeds](http://127.0.0.1:8765/studies.html?study=keplerunsampled) against 48 evolving opponents, Shield scored 83.59% and Lumen scored 36.72%. Both players get the same feed in the simulator comparisons. Only the bot has extra delay in the arena.
- [Strand](season7/strand/README.md#altered-opponents) scored 96.69% against 48 altered opponents across fourteen settings. In the [second simulator](http://127.0.0.1:8765/studies.html?study=aurigarivalsnative), Haven 2 had the highest score against the evolving roster, with uncertainty about the ordering.
- [Estrel](season7/estrel/README.md) tried to improve Factory in 21,780 games. The [fresh comparison](http://127.0.0.1:8765/studies.html?study=estrelleaders) against three Spread Shot leaders favored School by 0.60 points with a paired interval crossing zero. School remains the Factory reference.

Start the [open league dashboard](http://127.0.0.1:8765/series7.html) with `npm run dashboard` or play in the [local arena](http://127.0.0.1:8090/) with `npm run arena`. A command-line duel takes the seed, opponent, format, seat, time limit in seconds and player. Run `npm run duel -- 1711310000 Hunter standard 0 60 Windrose` to replay a 60-second match with one of the development leaders.

The [policy comparison tool](http://127.0.0.1:8765/studies.html) pairs both seats of every start. Filter by opponent and setting, swap the baseline, inspect outcome changes or export the selected games as CSV.

The comparison page loads a small index and one family of results at a time. Run `node season7/studies.js` to rebuild both. For offline analysis, `readStudies()` from [catalog.js](season7/catalog.js) reassembles the original keyed records and checks each page against its digest.

The league uses legal level-45 builds in the pinned simulator. Players observe their own rounded camera frames and the public map size. All claims here concern offline games. The public game and human win rates have not been measured.

**[Play the latest candidates](http://127.0.0.1:8090/)** in the local arena. Lumen and Auriga use the normal camera. Lumen 5 and Auriga 5 give the bot a two-tick camera and five ticks of input delay. Haven 2 remains the default.

- [Kepler](season7/kepler/README.md) reduced the 32-tick tracking error from 79.55 to 61.12 pixels with object attention and recurrent memory. Against [36 altered opponents](http://127.0.0.1:8765/studies.html?study=keplerrecheck) it scored 93.19% versus Lumen's 90.14% across 720 games each. It tied the flat model on the initial 144 games. Try Kepler 5 in the arena or replay `npm run duel -- 1799230035 Hunter lag7 1 60 Kepler`.
- [Shield and Solis](http://127.0.0.1:8765/studies.html?study=keplerbroader) target longer delays while preserving Lumen at short offsets. On three settings across 48 classes Shield scored 92.80%, Solis 91.23% and Lumen 54.60%. Each played 576 games. This measures a specific timing weakness in Lumen.
- [Lumen](season7/lumen/README.md) raised the score from 38.28% to 89.58% against 48 evolving pilots and from 71.55% to 94.73% across 48 fixed classes. Each arm played 768 games on four delayed settings. The main gain came from extending the timing rule to more opponents. [Compare against Auriga](http://127.0.0.1:8765/studies.html?study=lumenpreview) or replay a win with `npm run duel -- 1799000024 Hunter lag7 0 60 Lumen`.
- [Auriga](season7/auriga/README.md) combined the strongest earlier responses on one speed-five build. It scored 94.47% on the [second simulator's native feed](http://127.0.0.1:8765/studies.html?study=aurigafieldnative) against 48 fixed classes. Simple used linear forecasts and won one more game. Slow mirrors still scored more than half the points against Auriga with irregular delivery.
- [Selene](season7/selene/README.md) learned which side of the Spread Shot pattern to use. In [40 direct matches](http://127.0.0.1:8765/studies.html?study=seleneduel) against Lumen it scored 56.25% alone and 60% layered over Lumen. Adding aggressive movement reduced its score to 20%. A larger comparison is needed to rank the two aim variants.
- [Cove](season7/cove/README.md) tested sustained pursuit against Factory in 11,824 duels. Its movement changes reversed about as many wins as losses. [Compare the four new opponents](http://127.0.0.1:8765/studies.html?study=covetransfer).
- [Towline](season7/towline/README.md#learning-an-opening-and-a-follow-up) learned to choose two actions against Factory from 11,239 training games. The simple network scored best on both small tests. The attention and GRU combination did not establish a gain.
- [Tern](season7/tern/README.md#delayed-cameras-on-broader-fields) scored 63.82% across 48 classes but 42.68% against 48 evolving pilots with delayed inputs. The [second simulator](season7/strand/README.md#evolving-opponents-on-the-second-simulator) also shows why Strand's fixed-field result does not settle the choice of build.
- [Echo](season7/undertow2/README.md) gained 14.35 percentage points over Vortex in 324 games against Gunner Trappers on six delayed feeds. The extra 3.24 points over a linear forecast remain uncertain. [Inspect the new feeds](http://127.0.0.1:8765/studies.html?study=undertowtwounseen).
- [Swash](season7/swash/README.md) used a recurrent selector on 1,152 two-tick mirror games. It lost 20 fewer and won six fewer than Dual 5. [Compare with attention alone](http://127.0.0.1:8765/studies.html?study=swashnexthalf).
- [Spindrift](season7/spindrift/README.md) found a slow mirror that scored 69.38% against Vortex with irregular frames. Its defensive response [gained 4.58 points against six variants](http://127.0.0.1:8765/studies.html?study=spindriftfresh) and still scored only 40.56%.
- [Strand and Halo](season7/strand/README.md) were effectively tied across 48 classes in the second simulator. With 768 games each, Strand won 728, lost 31 and drew nine. Halo won 731, lost 33 and drew four. [Inspect the paired games](http://127.0.0.1:8765/studies.html?study=strandrosternative).
- [Monsoon on new odd-delay starts](http://127.0.0.1:8765/studies.html?study=monsoonrepeat) won 756 of 800 games. Its gain of 2.19 points over Exact includes displacement correction as well as the learned forecast. The [component comparison](http://127.0.0.1:8765/studies.html?study=monsoonmatched) shows their individual effects.
- [Monsoon and Exact](season7/monsoon/README.md) scored 98.44% and 98.05% on 16 variants of four classes under delayed camera delivery. On four other classes they scored 82.19% and 81.95%. Most of the improvement came from the simpler timing rule. Run `npm run duel -- 1794200036 Twin lag7 0 60 Exact` to see a 6.04-second win.
- [Lagoon](season7/lagoon/README.md) gained 4.02 points over Vortex on familiar opponents. Against 21 new training-league opponents it lost 19 fewer games but also won 23 fewer. [Strand](http://127.0.0.1:8765/studies.html?study=strandfirst) tests this build with Halo tracking.
- [Vortex](http://127.0.0.1:8765/studies.html?study=vortexhalffive) scored 96.25% against 48 fixed classes on the four standard two-tick settings. The comparison with Haven 2 improved by 1.35 points [0.44, 2.29] across 1,920 games per policy.

- [Gyre](season7/gyre/README.md#held-out-mirror-comparison) gained 3.47 percentage points over its own settings with the network removed. [Neural](season7/gannet/README.md#full-rate-ablation) gained 0.68 points over Pair on 48 opponents. Both tests kept the build fixed.
- [Sounder](season7/sounder/README.md) learned to estimate the bearing of an unseen Factory. Better predictions translated into mixed game results.

The [second simulator](season7/plover/CIRRUS.md#second-simulator) gave Cirrus 93.64% and Narrow 93.86% against 50 opponents on its native feed. [Double Q](season7/expectile/README.md#larger-replications) beat implicit Q-learning on two larger replications. [Kelp](season7/kelp/README.md) learns from pairs of trajectories with identical starts. [Shoal](season7/shoal/README.md) shows why an apparent gain against one Factory pilot did not generalize.

**[Cirrus](season7/plover/CIRRUS.md)** is playable in the [local arena](http://127.0.0.1:8090/). It combines Early and Halo. In a [six-class timing challenge](http://127.0.0.1:8765/studies.html?study=cirrusjoin), Cirrus scored 67.62% compared with 41.93% for Vortex and 64.50% for Early. The arena gives only the bot a two-tick camera and one tick of input delay.

Run `npm run duel -- 1789060036 Predator half 1 60 Cirrus` for a win after 8.72 seconds. Substitute `Vortex` for a loss after 7.84 seconds. In this example both players have a two-tick camera without extra delay.

- [Vortex against 48 classes](season7/gannet/README.md#full-rate-and-irregular-delivery) scored 94.25% at full rate and 94.13% with irregular delivery. The fixed roster includes School and Haven 2. [Solent](season7/solent/README.md) tried to improve the Factory matchup and left the score unchanged.
- [Halo and Plover](season7/plover/README.md) restored a learned response against Hunter and Predator. On new two-tick opponents Halo gained 2.27 points over Vortex in the first simulator and 7.23 in the second. An extra visual check helped in the first simulator and hurt in the second.
- [Early](season7/tern/README.md#three-short-delays) won 792 of 864 games against twelve variants of four classes on three delayed feeds. Vortex won 406. The size of that gap is specific to this timing challenge.
- [Vortex](season7/gannet/README.md#two-tick-mirrors-in-the-first-simulator) beat Rapid 5 by 25.29 points against eight related mirror pilots. Its gain fell to 1.96 points against fourteen evolved pilots, with an interval spanning zero.

**[Petrel](season7/petrel/README.md)** is available in the [local arena](http://127.0.0.1:8090/). Its room gives the bot every other frame and delays its input by one tick. Petrel gained 21.53 percentage points over Vortex on [odd offsets](http://127.0.0.1:8765/studies.html?study=petrelodd) and 29.17 on [unfamiliar feeds](http://127.0.0.1:8765/studies.html?study=petrelunfamiliar). The tests covered four opponent classes. In 448 games on three other panels it made no changes. [Tern](season7/tern/README.md) tests whether to keep correcting aim during late movement.

Run `npm run duel -- 1769735001 Twin lag1 0 60 Petrel` for a win in 32.84 seconds. Substitute `Vortex` to see a loss in 32 seconds. In this offline replay both sides have the same delayed feed.

**[Vortex](season7/gannet/README.md)** is playable in the [local arena](http://127.0.0.1:8090/). It combines Dual 5, Arc and a neural decision about late movement. Against [26 opponents in the second simulator](http://127.0.0.1:8765/studies.html?study=gannetsiblingnative) it won 1,136 games, lost 110 and drew two. With half credit for draws and equal weight per opponent, that is 91.11% versus 87.94% for Rapid 5. The gain was 3.17 points with a 95% interval of [1.88, 4.45]. The [first simulator trial](http://127.0.0.1:8765/studies.html?study=vortex) used only two starts per opponent and setting. Haven 2 remains the default.

Run `npm run duel -- 2140500036 Haven2 sampled 0 60 Vortex` to watch the outcome in the terminal. Vortex wins in 36.20 seconds. Substitute `Rapid5` for the same start and the game ends in a loss after 55.04 seconds.

- [Vortex against 50 opponents](http://127.0.0.1:8765/studies.html?study=gannetexpandednative) confirmed a smaller advantage on fresh starts. Vortex scored 91.08%, Rapid 5 scored 89.71% and Haven 2 scored 88.13% in 1,200 games each. This measures the second simulator with its two-tick camera.
- [Dual 5 against eight mirror pilots](http://127.0.0.1:8765/studies.html?study=gannetmirrorsnative) gained 17.81 points over Rapid 5 on 320 games each. Against [fourteen evolved pilots](http://127.0.0.1:8765/studies.html?study=gannetevolvednative) the same change broke even.
- [Auk](season7/auk/README.md#combining-15-searches) combined 15 searches. The selected player gained 5.80 points on eight difficult Hunter and Predator opponents but lost ground across the other 46 classes.
- [Kittiwake](season7/kittiwake/README.md#frozen-candidate) learned to predict how long the simulator will hold an action. Against [twenty new variants](http://127.0.0.1:8765/studies.html?study=kittiwakemain) it raised Rapid 5’s score by 5.38 points. On a [slower connection](http://127.0.0.1:8765/studies.html?study=kittiwakeshift&condition=slower) it gave up four wins in 40 games.
- [Stride](season7/stride/README.md) tried holding commands between updates on a full-rate feed. It lost all 48 games when it used odd frames. [Refraction](season7/refraction/README.md#follow-up) improved forecast accuracy but its score gains remained uncertain in 9,600 mirror games.
- [Expanded Trim](season7/trim/README.md#expanded-training) trained 16 models on 104,061 games. The best new model in the [small Vortex screen](http://127.0.0.1:8765/studies.html?study=trimlarger) improved by just half a game of credit. [Lantern](season7/lantern/README.md) reduced early losses against Penta Shot but also gave up early wins.
- [Ratio](season7/gannet/QUILL.md) gained 0.86 points over Vortex on its first screen using an offline actor and an imitation model. The gain shrank to 0.23 points on [32 other opponents](http://127.0.0.1:8765/studies.html?study=trimquill) and 0.08 on [50 opponents in the second simulator](http://127.0.0.1:8765/studies.html?study=gannetquillnative). Both replications were inconclusive.
- [Luff on Rapid 5](season7/luff/README.md#rapid-5-and-the-late-switch) improved the score by 0.21 points on the fixed 48-class field. In the [evolving training league](season7/sundial/README.md#training-league-after-epoch-two), Haven 2 held its ground against all six challengers.
- [Neap](season7/gyre/README.md#neap--full-rate-self-play-inside-vortex) runs full-rate self-play inside the deployed Vortex build. The paired search targets Vortex, other recent challengers and an archive of earlier responses.
- [Full-rate Vortex](http://127.0.0.1:8765/studies.html?study=vortexregular) converted five losses to draws and a draw to a win with a learned choice between two mirror responses. This small screen had 120 games per arm.
- [Dual 4](season7/estuary/low/README.md) beat three Factory pilots in 70 of 72 two-tick games, up from 64 for Dual 5. Across [all 36 opponents](http://127.0.0.1:8765/studies.html?study=dualstatsmain), Dual 5 scored 92.13% and Dual 4 scored 91.15%.
- [Luff](season7/luff/README.md#wider-replication) raised its underlying pilot’s score by 1.41 percentage points on familiar classes and just 0.012 on eight other classes. [Keelson](season7/keelson/README.md) added thirteen wins and thirteen losses in 384 mirror games, tying Vortex on score.
- [Stout](http://127.0.0.1:8765/studies.html?study=sunfragile) beat Haven 2’s score by 2.81 points in a six-class test. [Sundial at the original speed](season7/sundial/README.md#speed-and-the-opponent-mix) had no clear lead in two full 48-class trials.

**[Dual 5](season7/gyre/README.md)** is available in the [local arena](http://127.0.0.1:8090/). Choose Dual 5 to play a Spread Shot mirror with identical builds. The bot observes every other tick. In the [two-tick trial](http://127.0.0.1:8765/studies.html?study=gyrehalves) Dual 5 won 91 games against Rapid 5's 34 over 160 games each, scoring 72.19% versus 51.56%. A [small second-simulator trial](http://127.0.0.1:8765/studies.html?study=gannetscoutnative) also favored Dual 5.

Run `npm run duel -- 1768100022 Haven2 sampled 0 60 Dual5` for a recorded starting position, then replace `Dual5` with `Rapid5` for the paired baseline. The command-line player accepts the [camera settings](season7/polar/bench.js) used in the studies, including `sampled`, `half`, `near`, `far` and `burst`.

- [Gannet](season7/gannet/README.md) combined Arc, Gyre and a neural tactic selector. On [26 opponents in the second simulator](http://127.0.0.1:8765/studies.html?study=gannetsiblingnative) it gained 2.38 points by class over Rapid 5. Removing the learned late decision reduced the gain to 0.93.
- [Foil](season7/foil/README.md) learned when to use Gyre from 2,400 matched histories. Its early gains were small and inconsistent on fresh opponents.

**[Rapid 5 vs Haven 2](http://127.0.0.1:8765/studies.html?study=rapidfield)** covers 32,256 games with a third speed-seven control. Rapid 5 scored 95.00% versus Haven 2's 94.24% across 48 classes and 14 settings. It recorded 105 fewer losses and 48 more draws. Its toughest matchup was [Spread Shot](http://127.0.0.1:8765/studies.html?study=rapidfield&enemy=SpreadShot) at 50.67%. The new [Estuary experiment](season7/estuary/FIRST.md) tests which pilots hold up when opponents adapt.

- **[Arc](season7/spindle/rock/README.md)** is playable. Select Arc in the [arena](http://127.0.0.1:8090/) or run `npm run duel -- 2130300000 Rocketeer standard 0 60 Arc`. Its score against [five modified Rocketeers](http://127.0.0.1:8765/studies.html?study=arcnovel) rose from Rapid 5’s 90.95% to 99.05%. In the [second simulator](http://127.0.0.1:8765/studies.html?study=arcsiblingnative) it lost four games versus 22 for Rapid 5. This is a specialist change.
- [A second 48-class roster](http://127.0.0.1:8765/studies.html?study=rapidchanged) put Rapid 5 at **96.09% versus 94.78%** for Haven 2, with 86 fewer losses in 9,408 games each. On [48 changed opponents](http://127.0.0.1:8765/studies.html?study=rapidintense), the steering correction at speed five gained 0.65 points with 24 more losses and 136 fewer draws.
- [Estuary](season7/estuary/README.md) fitted a mixture of nine pilots. The best single pilot, Armor, scored 73.45% against Rapid 5’s 72.82% across two equally weighted panels. The gap is uncertain. In the [Factory follow-up](http://127.0.0.1:8765/studies.html?study=estuaryfactory), Armor gained 3.37 points over Rapid 5. A simpler speed-three build produced identical records in all 504 games.
- [Whorl](season7/whorl/README.md) tested a new way of reversing direction against Triplet. It gained one win in 336 games.
- [Luff](season7/luff/README.md) trained on 93,588 duels to choose a late tactic from the camera history. On [eight new opponents](http://127.0.0.1:8765/studies.html?study=lufffresh), the selective forest raised Rapid 5’s score from 89.84% to 92.58% in 128 games per player.
- [Tack](season7/tack/README.md) lost 19 games against [six Penta Shot pilots](http://127.0.0.1:8765/studies.html?study=tackdirected), versus 27 for Rapid 5. The matches took longer and the 1.19-point score gain is uncertain. [Overlook](season7/overlook/README.md) tested a wider response to opponents leaving the camera and failed to improve consistently.
- [Eight build and steering variants](http://127.0.0.1:8765/studies.html?study=fenderfield) played 43,008 games with School and Haven 2 on the roster. Delaying Rapid 5’s steering change to tick 240 gained only 0.12 percentage points. [Arc](http://127.0.0.1:8765/studies.html?study=arcrepeatnative) replicated its Rocketeer gain against twelve further variants in the second simulator.
- [Fjord](season7/fjord/README.md) tries two decisions per Spread Shot mirror. Its first [96-game comparison](http://127.0.0.1:8765/studies.html?study=fjorddev) tied Rapid 5, with 91 draws for the learned policy. [Tandem](season7/tandem/README.md) narrowed the gap to Windrose after 157,576 training games. The larger attention and GRU selector [scored 68.25% versus 69.00%](http://127.0.0.1:8765/studies.html?study=tandemtransfer).
- [Spindle](season7/spindle/README.md) gained 5.65 points against [three stock Auto Gunners](http://127.0.0.1:8765/studies.html?study=spindleopening), but only 0.18 points against [five mutated opponents](http://127.0.0.1:8765/studies.html?study=spindlenovel). [Refraction](season7/refraction/README.md) improved camera forecasts without a clear gain in mirror play.
- **[Haven 2](season7/sirocco/README.md)** is playable in the arena and with `npm run duel -- 1791400000 Hunter standard 0 60 Haven2`. On the [fixed 48-class roster](http://127.0.0.1:8765/studies.html?study=havengeneral) it scored 94.28% versus Windrose’s 93.06% in 16,128 games per bot. On an alternate roster it scored 93.43% versus 89.63% in 6,720 games per bot. Most of the gain came on irregular camera feeds. [Inspect the paired games](http://127.0.0.1:8765/studies.html?study=haven2).
- The [six Factory opponents](http://127.0.0.1:8765/studies.html?study=rapidfactories) from league training and School exposed a 3.46-point gain for Rapid 5 over Haven 2. Changing only the equipped stats produced the same results. Across [all 48 classes](http://127.0.0.1:8765/studies.html?study=schoolbreadth), School scored 86.96% as a Factory player.
- [Tidepool](season7/tidepool/README.md) checks observed response times before accepting a correction against Gunner Trapper. It gained 2.73 points in the [Rapid 5 burst test](http://127.0.0.1:8765/studies.html?study=tidepoolrapidburst), with uncertainty spanning a tie. [Eight other timings](http://127.0.0.1:8765/studies.html?study=tidepoolrapidshift) exposed a remaining weakness under heavy delay.
- [Relay](season7/relay/README.md) trains a recurrent stopping rule to decide when to give Rapid control. All 24 fits shared 971 training games. On eight changed opponents the best learned rule scored 98.44% versus Rapid's 98.63%. [Compare the 15 policies](http://127.0.0.1:8765/studies.html?study=relaydev).
- **[Rapid 5](season7/sundial/README.md)** is a playable challenger. Choose Rapid 5 in the [local arena](http://127.0.0.1:8090/) or run `npm run duel -- 2003999701 Haven2 standard 0 60 Rapid5`. It trades two speed points for durability and adds a recurrent steering correction. Its early gain of 5.80 points on the [sibling simulator](http://127.0.0.1:8765/studies.html?study=rapidnative) fell to 0.69 points in a [larger test](http://127.0.0.1:8765/studies.html?study=crossednative) with 26 opponents, 936 games per bot and equal weight per class. The interval includes a tie. The dashboard weights individual opponents equally.
- [Gyre](season7/gyre/README.md) completed 319,680 training games across three camera patterns. In [9,600 mirror games](http://127.0.0.1:8765/studies.html?study=gyrepool) its full-rate correction gained 1.27 points at speed five and 0.54 points at speed seven. The speed-seven interval includes zero. [Veer](season7/veer/README.md) and [Downbeat](season7/downbeat/README.md) tested further changes to movement and timing.
- [Spoke](season7/spoke/README.md) adjusts late pursuit against Octo Tank. [Variable gained 2.04 points](http://127.0.0.1:8765/studies.html?study=spokeradial). [Rapid 5 tied](http://127.0.0.1:8765/studies.html?study=spokerapid) its unchanged version. Both comparisons use 14 settings and seven opponents.
- [Weir](season7/weir/README.md) tested alternate movement and aim against Gunner Trapper. Its learned timing rule scored 78.24% versus 78.65% for Haven 2. The difference remains uncertain.
- [Knot](season7/knot/README.md) estimated the opposing Spread Shot speed correctly in all 645 openings where it reported a value by tick 96, with 27 abstentions. On [six unfamiliar opponents](http://127.0.0.1:8765/studies.html?study=knottransfer), its recurrent Double Q controller scored 57.47% versus 58.68% for the underlying pilot.
- [Trim](season7/trim/README.md) trains a recurrent Double Q controller on four builds. At speed 5, absent from training, it improved the same-build score by 2.03 points against eight classes. On a [broader 48-class test](season7/ballast/README.md#combining-a-slower-build-with-trained-movement) it lost 0.90 points with Haven 2 as its pilot. The largest drop came against Annihilator.
- **[Windrose](season7/windrose/README.md)** scored 92.62% against Orrery’s 90.26% across 48 classes and 14 settings. It won 14,774 of 16,128 games, lost 1,026 and drew 328. Windrose also gained 1.74 points in a second simulator with equal weight per class. [Explore the losses and gains by matchup](http://127.0.0.1:8765/series7.html#windrose) or select Windrose in the local arena.
- **[Align](season7/gust/README.md)** scored 94.01% against Windrose’s 92.95% on 13,440 games each, concentrated in five irregular delivery settings. It also beat a recurrent Double Q learner on that learner’s 288-game pilot test. [Compass](season7/compass/README.md) improved the same base with a different forecast.
- [Tiller](season7/tiller/README.md) compared recurrent PPO and a leave-one-out policy gradient on identical Factory starts. After 52,224 games per method, they scored 81.68% and 81.84% versus 81.51% for Sextant GRU. Both paired intervals included zero. A second PPO fit beat its base by 2.00 points, but the gain narrowed to 0.31 points after transfer to Windrose, with an interval spanning zero.
- **[School](season7/school/README.md)** is a playable Factory specialist. It scored 47.72% against [14 other Spread Shot pilots](http://127.0.0.1:8765/studies.html?study=schoolplayers), ahead of Kitehawk at 34.38% and the hand-selected pursuit rule at 44.38%. On the [four training opponents](http://127.0.0.1:8765/studies.html?study=schoolrematch) it scored 35.90% in 4,480 fresh games.
- [Council](season7/council/README.md) learns when to switch away from Haven 2 after 32 ticks. It broke even against [ten changed pilots](http://127.0.0.1:8765/studies.html?study=councilfresh), with one extra win and one more loss.
- [Kitehawk](season7/kitehawk/README.md) is a playable Factory specialist. It scored 46.88% against four Spread Shot pilots in five settings and 35.73% in the 14-setting follow-up against Windrose, Orrery, Orbitals and Polar. Both comparisons favored it over Osprey.
- [Zephyr](season7/zephyr/README.md) tested forecasts in 28,096 games. Adding an action-conditioned forecast to Windrose gave +0.09 points against nine Spread Shot rivals, with an interval spanning zero.
- [Arcade](season7/arcade/README.md) learned to choose between four tactics in delayed Spread Shot mirrors. It tied PrismArc on the held opponents and the adversarial follow-up. Windrose keeps PrismArc.
- [Trellis](season7/trellis/README.md) improved Orrery's score from 92.31% to 97.70% across 30 new trap specialists. [Starling](season7/starling/README.md) improved Hunter and Predator play, with a regression on one Predator setting. [PrismArc](season7/prismarc/README.md) gained 3.78 points against eight Spread Shot policies. [Thicket](season7/thicket/README.md) did not improve the Gunner Trapper matchup and stays out of Windrose.
- [Halyard](season7/halyard/README.md) tested learned Attention Residuals across eight sublayers. On [fresh starts](http://127.0.0.1:8765/series7.html#depth) it scored 94.65% versus 94.71% for the scaled GRU. The GRU used about one fifth as much CPU time. [Capstan](season7/capstan/README.md) separated the impact of selector size from the two movement corrections.
- **[Orrery](season7/orrery/README.md)** improves opponent recognition and adds two learned responses to Sextant GRU. On a fresh panel of 48 classes it scored 90.09%, ahead of Sextant GRU at 88.07% and Equinox at 86.96%. [See every outcome change](http://127.0.0.1:8765/series7.html#orrery) or run `npm run duel -- 1571400000 Rocketeer standard 0 60 Orrery`.
- [Leeward](season7/leeward/README.md) improved Rocketeer and Hybrid scores by 11.04 points. [Switchback](season7/switchback/README.md) learned when to change movement against Twin and Triplet, gaining 4.58 points over Sextant GRU. [Mainsail](season7/mainsail/README.md) and the larger [HelixMove](season7/helixmove/README.md) experiment found no conclusive overall advantage in mirrors.
- [Expanded Sextant training](http://127.0.0.1:8765/series7.html#scale) used 185,684 simulations. Attention with a GRU scored 91.69% on development, narrowly ahead of mean pooling with a GRU at 91.63%. [Training commands and timings](season7/sextant/README.md#larger-run).
- [Updraft](season7/updraft/README.md) won 1,533 of 1,536 games against Tri-Angle and Booster opponents. [Osprey](season7/osprey/README.md) tested Factory control, improving on its parent by 3.58 points across six familiar rivals. Against the three Spread Shot rivals its score remained below 40%.
- **[Sextant and Sextant GRU](season7/sextant/README.md)** choose a tactic after watching the opening. Across [14 changed opponents](http://127.0.0.1:8765/series7.html#sextant), GRU scored 91.80%, the small selector 91.29% and Equinox 83.68%. The difference between the two selectors remained uncertain. [Switch between the bots in a matched replay](http://127.0.0.1:8765/series7.html#replays) or play them in the arena. Try `npm run duel -- 1513100000 AutoGunner standard 0 60 SextantGRU`.
- **[Outlier](season7/outlier/README.md)** is a playable Auto Gunner. It beat most earlier Spread Shot opponents, but struggled against Overlord. On a dedicated Auto Gunner stress test with Outlier and the Wild original, Sextant won 506 of 512 games. Both rivals share a movement policy. Try `npm run duel -- 1513100032 Outlier standard 0 60 Sextant`.
- [Turnstile](season7/turnstile/README.md) improved Twin and Triplet scores by turning draws into wins at the cost of more losses. [Bramble](season7/bramble/README.md) improved two trap matchups on uneven updates. [Closeout](season7/closeout/README.md) and [HelixMove](season7/helixmove/README.md) tested movement in Spread Shot mirrors without establishing a clear winner.
- **[Riptide](season7/riptide/README.md)** is a hand-coded Spread Shot bot. It scored 71.22% against the eight [Gauntlet specialists](http://127.0.0.1:8765/gauntlet.html#riptide) on panel 2, versus Jetty’s 62.89% on the same starts. It went 69–46–141 against Jetty directly. Run `npm run duel -- 1902999900 Jetty standard 0 60 Riptide` to play one of their duels.
- **[Equinox](season7/equinox/README.md)** is playable in the local arena. It adds two visual responses to Solstice. Against [12 modified opponents across four difficult classes](http://127.0.0.1:8765/series7.html#equinox), it scored 85.26% versus 61.94% for Solstice. Its gain narrowed to 5.64 points on a different panel in the second simulator. Try `npm run duel -- 1343000000 AutoTrapper standard 0 60 Equinox`.
- The [expanded CompassAim run](season7/compassaim/README.md#larger-independent-replicate) covered 110,880 games. It scored 93.93%, ahead of Coast at 92.92% and Solstice at 92.39% on the same 3,840 paired starts. [Sonar](season7/sonar/SCALE.md#result) trailed its single-frame control by 0.54 points.
- [Lodestar](season7/lodestar/README.md#expanded-comparison) improved Facets by 2.11 points on full-rate layouts. Its action-conditioned forecasts beat a control that ignored the proposed angle. [Cascade](season7/cascade/README.md#three-completed-replications) trailed Orbitals by 4.98 points across three independent fits.
- [CompassAim](season7/compassaim/README.md) learns which of three forecasts to use from matched alternative actions. Its pilot improved Equinox by 0.74 points on a separate 15-class panel. [PrismShift](season7/prismshift/README.md) traded wins for draws and had an inconclusive net change against its movement control.
- **[Solstice and Facets](season7/solstice/README.md)** add a long-range aim forecast. On [35,712 offline games](http://127.0.0.1:8765/series7.html#classes), Solstice scored 85.71%, Facets 82.14% and Polar 78.05% with equal weight on 43 rival classes. The simpler motion-only control tied the learned forecast within uncertainty on 15 changed opponents. Both published bots are playable. Try `npm run duel -- 1340600000 Ranger standard 0 60 Solstice`.
- **[Polar](season7/polar/README.md)** is playable in the local arena. It combines Aurora with three specialists for delayed Spread Shot, Factory and Streamliner duels. Try `npm run duel -- 1340900000 Direct standard 0 60 Polar`.
- On the [88,000-game historical league](season7/clash/README.md), Polar, Facets and Solstice tied at 93.875% with identical outcomes. **[Aurora](models/aurora.json)** had 3,668 wins, 172 losses and 160 draws against the same 20 policies. Draws count for half a point. Its score of 93.70% is statistically close to [Intercept](season7/intercept/README.md) at 93.53% and [Northstar](season7/north/README.md) at 93.50%. These leaders use Spread Shot with build 0/2/3/7/7/7/7/0 in game order.
- **[Learned aim](http://127.0.0.1:8765/series7.html#forecastStudy)** improved by 21.14 percentage points over the frozen pilot in a 6,144-game test against Spread Shot rivals. Try the synchronized replays to see where it helped and where it cost a win.
- **[Flux](season7/flux/README.md)** compares the original PPO, recurrent PPO with attention and recurrent Double Q after 20,480 training games each. The frozen Summit pilot scored highest on the primary panel. Original PPO led on the second simulator.
- **[Tidal](models/tidal.json)** scored 86.93% on the earlier development panel. It combines a tactic found with V-trace, visual timing, projected projectile collisions and a Factory response.
- **[Tempest](models/tempest.json)** tests a timing correction on top of Tidal. [Skimmer checks](season7/resync/README.md) include fixed latency, irregular updates and missed frames.
- **[Echo](season7/memory/README.md)** and **[Pulse](season7/pulse/README.md)** compare entity attention and recurrent memory to a frozen pilot and baseline PPO. [Parallax](season7/parallax/README.md) learns a short forecast and [Contrast](season7/contrast/README.md) tests five choices from one shared decision.
- **[Kestrel](models/kestrel.json)** combines a timing tactic learned with V-trace, visual timing correction and responses to traps, Factory minions and hard-to-see projectiles. It won 4,028 of 4,080 games on a deliberately trap-heavy check. The second engine recorded 2,827 wins in 2,832 scripted games. Those scripts are weak opponents, so keep this compatibility check separate from the competitive league. [Evidence and reproduction](season7/nettle/README.md).
- **Dance** led the first six-player Spread Shot development screen. In 3,200 paired league games it won 2,668, lost 197 and drew 335, scoring 88.6%. Its strongest counter in this panel was Sparrow. **Bolt** scored 87.3% and **Sieve** scored 78.1% on those same starts. The roster favors drone matchups. [Replay the league](season7/README.md#new-league-and-learning-methods).
- **Oracle** learned when to override Snow by replaying alternative actions. It scored 71.15% against 68.23% for its frozen pilot on 650 new starts played in both seats. See [Oracle](season7/oracle/README.md) and the [attention and memory comparison](season7/memory/README.md).
- **Pioneer**, **Talon** and **Snow** use learned PPO decisions with an Overlord controller. **Sieve** and **Lake** use a Spread Shot controller that can redirect staggered shots to intercept drones. **Orbit** and **Prism** are earlier search winners.
- Across the first eight PPO runs, the best checkpoint by a separate selection panel for each run gained between 3.3 and 12.7 score points over its exact controller without a network. Pioneer went 349–67–4 against 15 opponents, compared with 307–112–1 for its frozen pilot. Each comparison uses the same 210 starts in both seats. Three of the eight 95% intervals include zero. See [the paired results](dashboard/s7-ppo.json).
- See the [training guide](season7/README.md) for the portable PPO recipe, other challengers and the two simulator settings.

## Earlier comparison · Booster against Tempo

**Tempo won all 256 games in this earlier comparison against fix3.** Danny's agent is the PPO self-play Booster in `danny/booster/`. The snapshot used here is [fix3 update 2650](../danny/booster/models/fix3_2650.pt) after 108.5 million steps, with build 0/2/3/0/7/7/7/7. The Series 06 representative is [Tempo](models/tempo.json), a Penta Shot with 7/7/7/7/5/0/0/0. Play Danny's bot yourself in [the local arena](#play-the-bots-yourself).

[The port](versus/booster.js) runs the exported actor ([weights](models/danny-fix3-2650.json), 963,619 floats) in plain JS with argmax actions, as in his live play and held-out validation. His [Observation.ts and Tanks.ts](versus/headless.js) are compiled unchanged into the pinned upstream engine. With his physics multipliers at their default of 1, his vendored server matches that engine. As in his env, the bot decides every two ticks, picks one of 8 move directions, aims at a point 400 units out and holds fire. Penta Shot is a held-out class in his training, so its identity is hidden and only its class descriptor shows.

Two checks back the port:

- On 40 recorded observations the JS logits match his PyTorch model within 2e-5, and every action agrees. See [the test](test/versus.test.js).
- Against his own full-skill scripted Penta Shot, using his evaluator's settings (his arena format, two ticks of latency, 90 seconds), the port went 29–66–105 in 200 games. His Python evaluator in his own simulator went 30–59–116 in 205 games. Run [versus/check.js](versus/check.js) with seeds 17900000 onward.

The panel used fresh starts with both seats, stock physics and no latency for either player. Results are from Danny's side.

| Format | Games | Danny wins | Tempo wins | Draws | Mean length | Danny damage dealt | Tempo damage dealt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rikhil's duel: 3,000 arena, no shapes, 60 s | 128 | 0 | 128 | 0 | 8.0 s | 1 HP | 179 HP |
| Danny's training format: 5,000–8,000 arena, 50–130 shapes, 90 s | 128 | 0 | 128 | 0 | 13.9 s | 1 HP | 176 HP |

Danny's Booster damaged Tempo in 16 of 256 games, by at most 54 HP. Tempo never dropped below 77 of its 138 HP. The longest game took 31.3 seconds. In his own evaluator, 88% of the Booster's front-gun shots against scripted Penta Shot came from beyond 1,200 units, and 2.2% of them hit. His scripted Penta Shot has no movement points, while Tempo has 7.

An independent check came from Danny's side. In aeb0de7 he wrote his own adapter that runs Tempo in his simulator. [versus/rival.py](versus/rival.py) used that adapter with his PyTorch model and his evaluator's settings, in his arena format at 90 seconds. Tempo won 200–0–0 with no latency for Danny and 200–0–0 with his evaluator's two ticks, on seeds 17200000 onward. Neither run uses this port.

Danny's observation is the exact server state of everything on his screen, as his live server provides. Tempo works from rounded camera frames. That difference favors Danny. All games start at level 45. Sampled actions, latency and the level-1 progression game were not tested. Seeds start at 17000000 for Rikhil's format and 17100000 for Danny's, 64 each. Results are in [dashboard/versus.json](dashboard/versus.json). The 256 games took 60 seconds with four workers.

```sh
node versus/panel.js                                    # replaces dashboard/versus.json
node versus/check.js                                    # port check against his scripted Penta Shot
python versus/rival.py --latency 2                      # his simulator and Tempo adapter (needs torch, built danny/booster/sim)
npm run duel -- 17000000 Tempo standard 0 60 Danny      # one game
python versus/export.py                                 # re-export the weights (needs torch)
```

## Experiment 06 · Break the draw

**[Tempo](models/tempo.json) is the new level-45 specialist.** Vanguard remains the Series 05 player for games that start at level 1. Open [the Series 06 dashboard](http://127.0.0.1:8765/series6.html) for the self-play matrix, seed comparisons and scrubber. The page reads atomic updates from the training scripts. Play against Tempo via `npm run arena` and [the local arena](http://127.0.0.1:8090/). For a reproducible headless duel, run the following from `rikhil/`.

```sh
npm run duel -- 8300000 Vanguard
npm run duel -- 8400000 Captain2 lag 1 60
npm run duel -- 9200000 Tempo standard 0 600
```

Arguments are seed, opponent, condition, zero-based seat and limit in seconds. Conditions are `standard`, `lag`, `physics`, `arena` and `wide`. Every match starts with two full-health Penta Shots, 7/7/7/7/5/0/0/0 and zero shapes. Each player gets its own delayed frame and public map size. The evaluator uses server health to end the game at the first knockout. Surviving the time limit together is a draw regardless of damage.

### Fusion · Switching between attack and defense

[Live results](http://127.0.0.1:8765/series6.html#fusion) · [All trials by stage](dashboard/s6-fuse.json) · [Frozen policy](models/fusion.json)

Fusion uses one camera history for two modes. It keeps Tempo's defensive settings and uses a tuned version of Inside's movement and aim to press. It estimates danger from visible projectile paths, watches for damage and backs off at low health. The choice also depends on the rival's distance, outward speed, wall proximity and elapsed time. The agent sees its own health. The evaluator reads both health values after the game.

The search ran 36 generations with 16 variants. Each variant played four games against Tempo on two paired starts, one mirror, and one against either Inside or the current parent. The first half ran for up to 19 seconds and the second for 35 seconds. Damage, remaining health, knockouts and decisive mirrors informed the search. Both players always start at level 45.

Six snapshots competed on 24 starts for a full minute each. The score was wins minus losses against Tempo, plus 0.2 for each decisive mirror. The chosen snapshot then faced Tempo for 60 seconds from both seats on each of 128 new starts. Inside played the same starts and seats against Tempo. Each mirror used a single game per start. The seed ranges for search, selection and final evaluation begin at 16000000, 16100000 and 16200000. The uncertainty intervals resample starts, keeping the two seats together.

To repeat the run, use `taskpolicy -b node season6/fuse.js` on macOS and then `node season6/fuse-report.js`. These commands replace the published data. The runner uses at most two workers and rests for 29% of the compute time after every 12 games. Set `S4_WORKERS=1` to lower the limit. Creating `runs/STOP-FUSE` ends the batch at the next check. The script starts from scratch on a new run.

Generation 6 won selection. The full run comprised 3,456 search games, 432 selection games and 768 final games. On the final panel Fusion went **8 wins, 7 losses and 241 draws** against Tempo. Inside finished 22–36–198. Fusion used attack mode for 49.1% of its ticks. It won from both seats on one of 128 starts. It drew 33 games that Inside lost and 19 games that Inside won. The win rate difference against Tempo was −5.5 percentage points versus Inside, with a paired 95% bootstrap interval of −9.4 to −2.0 points. Fusion mirrors resolved 8/128 starts. Tempo mirrors resolved 14/128. Tempo remains the default.

The [replay room](http://127.0.0.1:8765/series6.html#film) shows the fastest Fusion win that Inside failed to win, Inside from the same seat, a loss, a mirror knockout and a draw. The blue and yellow track marks the actual defensive and attacking ticks. Select Fusion in the [local arena](http://127.0.0.1:8090/) or replay the 21.12-second win with `npm run duel -- 16200048 Tempo standard 0 60 Fusion`. See [paired metrics](dashboard/s6-fusion-analysis.json) and [weights](models/fusion.json).

### Findings

On 24 fresh seeds with both seats tested against Vanguard, Captain2, Commander and Sentry, Tempo went **192 wins, 0 losses, 0 draws** within a minute. The median finish was 13.66 seconds. Vanguard went 4 wins, 1 loss and 187 draws on the same panel. The draw rate fell by 97.4 percentage points with a 95% paired bootstrap interval of 95.3 to 99.5 points over seeds. The 192 games reuse 24 starts. They tell us about this opponent set in this simulator. The two-minute confirmation set used different seeds and Tempo beat Vanguard and Captain2 in all 96 games.

| Separate 60-second tests against Vanguard and Captain2 | Wins | Losses | Draws |
| --- | ---: | ---: | ---: |
| Off-center placement from the local arena | 64 | 0 | 0 |
| Four physics multipliers varied by up to 5% | 57 | 1 | 6 |
| Input and view delay with jitter | 38 | 15 | 11 |
| Side increased from 3,000 to 6,000 | 46 | 0 | 18 |

**Mirrors remain unresolved.** Both seat assignments of identical policies replay one underlying game. All 24 original one-minute mirror starts timed out. On a separate [64-seed set](dashboard/s6-long.json), 5 games ended within a minute, 20 within two, 33 within three, 47 within five and 58 within ten. This is one cumulative follow-up per seed. The longer limit does not count toward the one-minute comparison.

### How it learned

The pilot estimates movement from rounded camera observations, tracks hazards and changes aim across the three emissions of its eight-tick cycle. Three cross-entropy searches tuned this controller through 21,360 games and 12,639,742 ticks. The searches took about 435 seconds of measured batch time with up to five workers. This is evolutionary self-play using hand-designed behavior. No new neural policy was trained.

1. [League](season6/train.js) trained for 40 generations and 10,560 games including older players, the current policy and past snapshots. Six snapshots and the initial circling pilot entered a separate 420-game selection. Generation 12 won on the combined score.
2. [Changes of pace](season6/overtime.js) added 3,600 games over 20 generations. A 384-game comparison selected Pulse16. Both versions swept the old bots, so the periodic change alone has no demonstrated advantage on the final panel. The burst version went 0 / 2 / 46 against the base version at one minute.
3. [Counterplay](season6/counter.js) trained for 36 generations and 7,200 games with independent aim adjustments for each part of the cycle. Generation 12 won selection but drew all 48 one-minute standard games against Tempo. A separate [timing search](season6/phase.js) selected a three-tick wait before firing, then scored 3 / 4 / 73 against Tempo on 40 fresh starts in both seats. Tempo retains the immediate start.

[Episode 07](dashboard/episodes/07.mp4) shows three recorded comparisons of seed 8300000 side by side at 2× speed. The dashboard replays sample every two ticks. These illustrative examples show the difference between a win and a mirror timeout. There is no measurement against public servers or proof of optimal play.

### Overtime · Challenging frozen Tempo

[Watch the new runs](http://127.0.0.1:8765/series6.html#press) or [replay a win, a loss and paired mirrors](http://127.0.0.1:8765/series6.html#film). Replay choices are illustrative. The fastest Trap win took 23.32 seconds. Reproduce it with `npm run duel -- 11200018 Tempo standard 1 60 Trap`. The optional sixth argument chooses the first player.

Press and Trap each ran 48 generations of 20 policies. Each policy faced Tempo on two starts from both seats and played its parent on another start from both seats. The first 20 generations used 20 seconds and the rest used 36. Press prioritized net damage. Trap varied its aim by firing phase, lateral motion and starting side, with more reward for damage dealt. Each search chose the best win minus loss count among eight snapshots on 12 separate paired starts.

Rally trained directly on identical-policy mirrors for 20 generations of 12 policies, with two mirror games and four against Tempo per candidate. The 40-second training score rewards a mirror knockout by 0.65, a win against Tempo by 1 and a loss by −1.4. Five snapshots competed on 12 selection starts at 60 seconds.

Each final panel uses 64 fresh starts, both seats against Tempo and one game per mirror on the same starts. Each row uses a different seed range. Mirror counts measure decisive games regardless of which side won. All three runs used evolutionary parameter search on the existing controller.

| Challenger | Wins vs Tempo | Losses | Draws | Decisive mirrors | Tempo mirrors on same starts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Press | 0 | 7 | 121 | 3/64 | 8/64 |
| Trap | 8 | 18 | 102 | 23/64 | 6/64 |
| Rally | 5 | 17 | 106 | 20/64 | 2/64 |

Tempo remains the incumbent. Trap ended 20 mirrors where Tempo timed out, and timed out on three where Tempo ended the game. This improvement comes with more head-to-head losses than wins. The next experiment should measure when a commitment is safe using recent incoming damage and visible openings. Keep new evaluation starts separate from the published panels.

Reproduce sequentially with `node season6/press.js`, `node season6/press.js --trap`, `node season6/rally.js` and `node season6/overtime-clips.js`. These commands overwrite the corresponding results. Training, selection and final seed ranges start at 10.5, 10.6 and 10.7 million for Press, 11.0, 11.1 and 11.2 million for Trap and 11.5, 11.6 and 11.7 million for Rally.

### Attack timing · Commit and Hunt

[Live matrix](http://127.0.0.1:8765/series6.html#commit) · [Replay room](http://127.0.0.1:8765/series6.html#film)

Both challengers start from Trap. Their controller estimates imminent danger, relative speed, distance and proximity to the wall from its own camera. It remembers recent damage. A learned threshold switches movement to a push for a limited time, with an early exit on lost visibility, low health or a hit. Guard mode still fires. Green in the chart shows how long the policy pushes. The replay label uses recorded action intervals.

Each evolutionary run fits 16 variants over 40 generations. Every variant plays two starts against Tempo and one against the current parent or original Trap, all from both seats. The first 16 generations use 26 seconds and the other 24 use 44. The search ranks variants by outcome, remaining health and damage. Hunt also gives credit for attacking up to 21.7% of a game, puts more weight on damage dealt, changes parameter ranges and learns how to adjust aim during a push. This comparison changes several things together.

Eight snapshots per run compete on 20 separate starts in both seats for 60 seconds. Commit selects by wins minus 1.1 times losses. Hunt selects by wins minus 0.8 times losses. Each frozen checkpoint then plays 80 fresh starts in both seats against Tempo. Guard uses that checkpoint with attacks disabled by an unreachable health threshold, preserving its other changes. Compare within each run because the seed sets differ. The mirror panels use one game per start.

| Run | Player vs Tempo | Wins | Losses | Draws |
| --- | --- | ---: | ---: | ---: |
| Commit | Commit | 5 | 19 | 136 |
| Commit | Guard | 5 | 17 | 138 |
| Commit | Trap | 12 | 19 | 129 |
| Hunt | Hunt | 14 | 18 | 128 |
| Hunt | Guard | 4 | 28 | 128 |
| Hunt | Trap | 15 | 14 | 131 |
| Hunt | Shifted schedule | 9 | 23 | 128 |

Commit pushed in 10/160 games. Hunt pushed in every game and spent 46.5% of ticks pushing. A post-hoc control gave Hunt the next start's schedule in the same seat, wrapping around at the end and skipping pushes without a visible rival. Different game lengths and visibility can change exposure. The five extra wins with reactive timing are preliminary. Original Trap still won more. Hunt resolved 10/80 mirrors against original Trap's 22/80 and Tempo's 9/80 on those starts. Neither challenger replaces Tempo.

Run sequentially from this folder with `node season6/commit.js`, `node season6/commit.js --hunt`, `node season6/schedule.js` and `node season6/commit-clips.js`. These overwrite the corresponding data. Replay one win with `npm run duel -- 12700017 Tempo standard 0 60 Hunt`. Training, selection and evaluation use separate ranges starting at 12.0, 12.1 and 12.2 million for Commit and 12.5, 12.6 and 12.7 million for Hunt.

### Pivot · Paired attack choices

[Results](http://127.0.0.1:8765/series6.html#pivot) · [Matched replays](http://127.0.0.1:8765/series6.html#film)

Pivot keeps Trap's normal behavior between pushes. From 800 training starts at 13000000+, four identical prefixes tested staying with Trap, closing directly or circling either way. One in five starts used Trap as the opponent, the rest used Tempo. In 683 cases the rival was visible at the decision. A ridge regression for each push predicts change in the eight-second score from knockout, remaining health and damage using visible motion, threats, health and position. Pivot checks every eight ticks, then waits 24 ticks after each scheduled push. Six thresholds competed on 24 starts in both seats at 13100000+. Zero tied for best win minus loss count and was selected first.

On 96 fresh one-minute starts at 13200000+, Pivot went 10 wins, 44 losses and 138 draws against Tempo in both seats. Original Trap went 18, 29 and 145. Pivot resolved 70/96 mirror games compared with Trap's 34/96. This made mirrors more decisive but cost wins against Tempo. The replays show the first improvement and regression relative to Trap on matched starts.

Run `node season6/pairs.js` then `node season6/pivot-clips.js` to replace these results. Use `npm run duel -- 13200000 Tempo standard 0 60 Pivot` for one match.

### Hand-built challengers · Inside and Corner

[Dashboard](http://127.0.0.1:8765/series6.html#pin) · [Matched results](dashboard/s6-pin.json) · [Replay room](http://127.0.0.1:8765/series6.html#film)

The first screen ran six combinations of Tempo and Trap on five starts each. The second screen tried six ways of pressuring Tempo on seven different starts. Selection scored wins minus 1.25 times losses plus 0.018 times mean damage margin. Both screens used both seats and one-minute limits. Inside uses Trap's aim with Tempo's movement, puts more weight on staying near center and closes the gap when the rival is backing away or nearing a wall. It shades its aim toward the center to block the escape. All decisions come from its own camera.

| Frozen match | Wins | Losses | Draws |
| --- | ---: | ---: | ---: |
| Inside vs Tempo | 7 | 11 | 46 |
| Inside vs Trap | 3 | 5 | 24 |
| Tempo vs Trap | 3 | 3 | 26 |
| Inside vs Pivot | 12 | 2 | 18 |
| Tempo vs Pivot | 4 | 1 | 27 |

Inside resolved 9/32 mirrors versus 6/32 for Tempo. These panels use seeds 15200000 onward, with 32 starts against Tempo and the first 16 against Trap and Pivot. Each mirror plays once. Other pairings swap seats. The replay room includes Inside’s fastest win and loss against Tempo. The arena offers Inside, Trap and Pivot alongside Tempo. Run `npm run duel -- 15200014 Tempo standard 1 60 Inside` to reproduce the 36.6-second win.

Corner uses [the earlier 2,400 exploratory games](dashboard/s6-horizon.json) without fitting a network. [The analysis](season6/review.js) measures the change in health advantage over the next three decisions or until game end against Tempo. At range, ordinary Trap movement had the smallest mean disadvantage. Within 430 screen pixels, circling in one direction looked promising in open space, and a direct push near a wall looked promising in 19 examples. These windows overlap, subsequent actions vary, and the small groups are noisy. Corner uses these as tactical hypotheses. It checks the distance every four ticks, backs off if health is below 40% or at least three projected threats approach, and otherwise tries the appropriate close-range tactic. A maneuver reserves 56 ticks.

On 32 fresh starts at 15300000 in both seats, Corner went 2–3–59 against Tempo while ordinary Trap went 6–5–53. Corner resolved only 6/32 mirror games compared with Trap’s 12/32. Keep Tempo as the general opponent. Inside is worth trying against Pivot. The small panels give limited evidence about new opponents.

The latest 592 games ran sequentially with a cooling pause after each one. To reproduce, run the scripts in order from this directory. They overwrite their published results.

```sh
node season6/scan.js
node season6/pin.js
node season6/verify-pin.js
node season6/inside-clips.js
node season6/corner.js
```

Local exploratory game logs remain in the ignored runs/horizon folder. The dashboard includes aggregate data. The optional Horizon trainer is unfinished and has only been syntax checked. No network was fitted or used for these results.

### Reproduce Series 06

Run the scripts sequentially from `rikhil/`. They overwrite the corresponding published data. The league resumes from `runs/s6/state.json` and checks for `runs/s6/STOP` at each generation. A clean checkout builds that state from scratch. The [evaluation](season6/evaluate.js) also works directly from the committed frozen weights. To replay one game without overwriting anything, use `npm run duel`.

```sh
node season6/baseline.js && node season6/probe.js
node season6/train.js 40 && node season6/select.js
node season6/overtime.js && node season6/freeze.js
node season6/evaluate.js && node season6/record.js
node season6/counter-probe.js && node season6/counter.js
node season6/challenge.js && node season6/long.js && node season6/phase.js
npm test
```

Optional video export uses the existing macOS fonts, Python dependencies and FFmpeg through `python3 season6/episode7.py`. The export is silent. To compare selected games using the original collision grid, run `SIM_EXACT_GRID=1 node --test --test-name-pattern='published Tempo' test/season6.test.js`.

## Experiment 02 · Relay

After setup, run one local match against the Series 01 controller. Choose a seed and either `small` or `full`. The command prints each player's final level, score, polygon XP, survival and build. Relay remains the default. The third command tries the experimental opening.

```sh
npm run play -- 85001 small
npm run play -- 84001 full
npm run play -- 89001 small candidate
```

[Relay](dashboard/relay.json) uses [Scout](season2/policy.js) to explore, farm and upgrade from Basic through Twin and Triple Shot to Penta Shot. Scout tracks visited cells and estimates movement from its delayed camera view. Relay selects separate parameters for arena sides up to 10,000 units. Only 7,000 and 22,300 were evaluated. To integrate it, instantiate `createScout(weights, sim.profile.side)` once per life, with the parsed Relay JSON and the public map side. Pass the returned function only that player's frame. See [the rollout loop](duel/rollout.js).

| Evaluation | Result |
| --- | --- |
| Solo, full map, normal XP, 16-minute limit | Scout reached level 45 and Penta Shot on 5/5 selection seeds and 5/5 fresh seeds. The combined median was 11m 15s in simulation. |
| Full map against Legacy, four seeds in both seats | 4 wins, 3 losses, 1 draw with Scout, the full-map policy used by Relay |
| Small map against Legacy, ten fresh seeds in both seats | Relay earned 12 wins and 8 losses. Scaling distances alone yielded 4 wins, 15 losses and 1 draw. |

Both 1v1 evaluations started at level 1. Half the small-map games included delay and jitter. Draws include timeouts with both players alive. The results cover a few seeds and one reference opponent. They do not establish optimality or transfer to live play.

### Competing for shapes

Both players share one arena, one population of shapes and normal scoring. Of 760 training games, 460 had two players, including 340 with both starting at level 1. In the [XP race](http://127.0.0.1:8765/#contest), the evaluator counts experience from squares, triangles and pentagons separately from crashers and other rewards. It also counts polygons both players damaged before one collected the XP. These counters are hidden from both controllers.

With Legacy as opponent, Relay was first to 1,000 shape XP in 3 of 20 small games and 3 of 8 full games. Neither player completed Penta Shot in those games. One full-map win ended when Relay reached level 45 before it could upgrade. In eight fresh full-map Relay mirror matches, three of the 16 players completed the upgrade across two games. Games stop at first death or timeout.

The first search used 480 training episodes, gradually lowering the starting level from 30 to 1 and revisiting hard seeds. The final generation missed Penta Shot on all five full-length selection runs, so Relay keeps Scout's original exploration parameters on large maps. The second search used 280 games against recent and historical policies sampled using a 96-game league. It tuned the compact-map parameters. Both searches tune hand-designed controllers.

### Reproduce the experiment

Run the following in order to replace the saved Series 02 weights, metrics and trajectories. Training and evaluation use up to five workers. Re-encoding the fourth video is optional and uses FFmpeg, NumPy, Pillow and macOS fonts.

```sh
node season2/baseline.js
node season2/train.js
node season2/eval.js
node season2/holdout.js
node season2/duels.js
node season2/response.js
node season2/contest.js
mkdir -p runs
python3 duel/episode4.py
```

## Experiment 03 · Strategy search

[The search](season3/search.js) evaluates a finite set of hand-written decision rules. The first round combines four ways to select food, two engagement rules and two movement rules. The next experiment tries three score thresholds for switching back to Relay, with first contact always ending the opening. Only the small-map player changes. Both players still follow the same Penta Shot upgrade path.

Score combines the game outcome with a bounded bonus for the difference in polygon XP. Selection weights the overall average and the weaker of the two opponent matchups equally. Each test panel uses fresh seeds, swapped seats, equal counts against Legacy and Relay, and a 3-minute limit. A candidate qualifies for verification if it improves score, wins and average XP margin while preserving the win–loss balance against each opponent.

| Paired panel | Candidate wins / losses / draws | Relay wins / losses / draws | First to 1,000 shape XP, candidate vs Relay |
| --- | --- | --- | --- |
| Sweep | 9 / 24 / 7 | 25 / 8 / 7 | 24 vs 14 |
| Sweep until 400 score or first contact | 28 / 8 / 4 | 21 / 12 / 7 | 12 vs 12 |

The [short opening](dashboard/candidate.json) qualified on the second panel. Against Relay directly on **24 additional seeds in both seats** it went 11 / 11 / 2 on standard physics and 10 / 12 / 2 with four physics multipliers randomized by up to 5%. There is no clear advantage. Relay remains the default.

To reproduce the 272 selection games, 160 panel games, 48 verification games and the branch example, run these commands after Experiment 02.

```sh
node season3/search.js
node season3/search.js --opening
node season3/verify.js
node season3/branch.js
```

[Branch replay](sim/branch.js) saves a seed, profile, joint input history and verification hash. Restoring a checkpoint replays the prefix, including queued packets, and warms fresh controllers on their own observations. Runtime grows with the prefix length. The [example](season3/branch.js) reproduces Relay's loss on selection seed 57005, then tries Sweep from tick 500. Both branches lost. The [dashboard](http://127.0.0.1:8765/#search) plots the paths. All simulations here use the local TypeScript engine on CPU.

## Experiment 04 · Pick your fights

**Commander replaced Relay as the pick, and Vanguard has since replaced Commander (Experiment 05).** Commander cleared the promotion bar on fresh seeds and held up on a further set that nothing was chosen on. Relay stays available and is still the default of `npm run play`. Open the [Series 04 page](http://127.0.0.1:8765/series4.html) after `npm run dashboard`.

```sh
npm run play -- 98001 small commander
npm run play -- 98001 small sentry
```

### What was wrong with Relay

On 210 diagnostic games from training seeds 91001–91030 on the small map:

- Every Relay death was a knockout. 97% of the damage it took came from the opponent and none from shapes.
- First sight came at a median of 14 seconds, near level 8. Seeing a rival flips Relay into a duel stance and its farming slows about five times. One mirror game held a standoff for 84 seconds.
- In 1,428 [controlled duels](season4/lab.js) between two Relays below level 25, a two-level lead won about 85% of the time and a four-level lead about 97%. Duels at levels 1 to 3 never ended. Triple Shot at 30 was no stronger than Twin at 25.

### The two new players

- [Sentry](season4/sentry.js) is rule-based and frozen in [models/sentry.json](models/sentry.json). It estimates the rival's level from its on-screen radius, attacks with a power edge, otherwise makes a fighting retreat, and tracks incoming bullets in its movement planner. Its fighting skill alone won 87 and lost 18 of 160 even-level duels against Relay.
- [Commander](season4/commander.js) is a small network that picks one of Sentry's five skills every 10 ticks from a 30-number summary of its own screen. It was [cloned](season4/imitate.js) from Sentry's rules with 99.7% agreement, then [trained](season4/train.js) for 78 PPO iterations and 9,360 games against itself, frozen snapshots and the fixed players. The frozen player is the snapshot from iteration 50, in [models/commander.json](models/commander.json). This is reinforcement learning over hand-written skills. Movement, aim and dodging are not learned.

### Results on fresh seeds

Candidates were frozen before any of these seeds were played. Each stage has its own seeds and every seed is played from both seats. Wins / losses / draws; draws are time limits with both alive.

| Final comparison, seeds 93001+ | Commander | Relay | First to 1,000 shape XP, Commander vs Relay | Commander Penta Shot |
| --- | --- | --- | --- | --- |
| Small · vs Legacy | 55 / 1 / 16 | 52 / 15 / 5 | 14/72 vs 17/72 | 0/72 |
| Small · vs Relay | 58 / 4 / 10 | mirror | 21/72 vs 24/72 | 0/72 |
| Small · vs Opening | 46 / 8 / 18 | 29 / 39 / 4 | 18/72 vs 25/72 | 0/72 |
| Full · vs Legacy | 19 / 0 / 1 | 12 / 7 / 1 | 5/20 vs 5/20 | 1/20 |
| Full · vs Relay | 14 / 0 / 6 | mirror | 9/20 vs 10/20 | 5/20 |

Against the same opponents on the same seeds, Commander's score per seed minus Relay's was **+0.55 [+0.45, +0.66]** on the small map (36 seeds) and **+0.70 [+0.47, +0.93]** on the full map (10 seeds). Score is wins minus losses per game. Intervals are 95% bootstrap ranges over seeds, and two seats on one seed count once. By condition on the small map: standard +0.54 [+0.39, +0.75], delay and jitter +0.56 [+0.39, +0.74], physics ±5% +0.56 [+0.38, +0.75].

| Independent verification, seeds 94001+ | Result |
| --- | --- |
| Commander vs Relay, small map, 36 seeds | 49 / 9 / 14, score +0.56 [+0.42, +0.69] |
| Commander vs Relay, full map, 10 seeds | 15 / 0 / 5, score +0.75 [+0.60, +0.90] |
| vs Rusher, an unseen close-range brawler, 12 seeds | Commander 11 / 8 / 5 · Relay 6 / 18 / 0 |
| vs Farmer, an unseen passive farmer, 12 seeds | Commander 21 / 1 / 2 · Relay 24 / 0 / 0 |
| Commander vs Sentry, 12 seeds | 6 / 3 / 15, score +0.12 [-0.08, +0.38] |

Selection on seeds 92001+ ranked six candidates over 576 games: the iteration-50 snapshot, three other snapshots, the untrained clone and Sentry. The top one went forward by a rule fixed beforehand.

### What this does not show

- Commander wins by knockouts. It does **not** farm faster: Relay reached 1,000 shape XP first in most games.
- A crude Rusher that nothing trained against held Commander to roughly even. Rushing is an open weakness.
- The learned gate is not shown to beat the hand-written rules. Commander against Sentry is within noise, and training showed no clear trend on its own progress checks. Policy entropy rose from 0.55 to 1.27 of a possible 1.61, so the policy drifted toward random skill choice. The iteration-50 snapshot was the best of six on 16 seeds, so part of its selection score is luck.
- Most games end before level 45. Completed Penta Shot upgrades are rare.
- Leading shots with an exact constant-velocity intercept was tried and dropped. Even-level duels fell from 87 wins and 23 losses to 69 and 49.
- Everything ran in the local simulator. There is no measured link to live play.

### Replay bank and film

[The bank](season4/bank.js) holds 247 moments from Relay's games on training seeds: just before first sight, a second before first fire, and after 90 ticks without XP. Each fork first replays the original game and must reproduce it exactly. Continuing from first sight, Relay itself went 56 / 24 / 9, Sentry 70 / 4 / 15 and Commander 73 / 3 / 13. These are biased examples and decided nothing. [Episode 05](dashboard/episodes/05.mp4) replays verification game 94010 from simulator telemetry.

### Reproduce

Development used about 5,170 games on training seeds plus 9,360 training games. The three evaluation stages used 1,300 games. To rerun the evaluation with the saved players:

```sh
node season4/evaluate.js selection runs/s4/rl/clone.json runs/s4/rl/C030.json runs/s4/rl/C050.json runs/s4/rl/C060.json runs/s4/rl/C078.json
node season4/freeze.js challenger
node season4/evaluate.js final
node season4/evaluate.js verify
node season4/bank.js
node season4/publish.js
```

The selection command needs the training snapshots under `runs/`, which are local. The other commands use tracked files. Workers default to five. `S4_MAX_WORKERS` raises the ceiling and `S4_WORKERS` sets the count.

## Play the bots yourself

```sh
npm run arena
```

Then open [http://127.0.0.1:8090](http://127.0.0.1:8090). Pick Danny, Tempo, Fusion, Inside, Trap, Pivot, Vanguard, Captain2, Captain, Commander, Sentry, Relay, Legacy or Rusher from the gamemode buttons. Type a name and press Enter.

- **Danny** is the other contributor's PPO Booster, checkpoint fix3 update 2650, run through the [JS port](#danny-vs-rikhil--booster-against-tempo). You are still a level-45 Penta Shot. His bot keeps his 0/2/3/0/7/7/7/7 Booster build and plays in the middle of his training format: a 6,500 arena with 90 shapes. His room keeps real scores because his policy observes them, so the round tally appears only in the notices and the terminal.

- Every tank, yours included, spawns at level 45 as Penta Shot with all 33 points spent as 7/7/7/7/5/0/0/0, the build the bots were trained with. You cannot max all eight stats at level 45, so "max stats" here means every point spent.
- The arena is 3,000 units square with no shapes, so the whole fight stays on screen. A round ends at the first knockout. After you win the next round starts in two seconds. After you lose, press Enter to respawn. Both tanks start each round at full health about 1,100 units apart.
- The leaderboard shows rounds won. Each round is also printed in the terminal and appended to `runs/arena/results.jsonl`.
- Bots act only on their own camera frames, exactly as in the simulator, with no added delay.
- This is the pinned upstream server running in real time on this machine, at 25 ticks per second. The page loads the game client's files from `static.diep.io`, as upstream DiepCustom does, so the first load needs an internet connection. Nothing connects to a public game server.
- The upstream WebSocket library has no build for Node 26, so [arena/socket.js](arena/socket.js) serves the socket directly. Opening a second tab on the same opponent replaces the first.

## Experiment 05 · The overnight league

**Vanguard replaces Commander as the pick.** It cleared a bar set beforehand on fresh seeds and held up on a further set. Relay is still the default of `npm run play`. Open the [Series 05 page](http://127.0.0.1:8765/series5.html) after `npm run dashboard`.

```sh
npm run play -- 98001 small vanguard
```

### What was built

- [Vanguard](season5/vanguard.js) is Sentry rebuilt for search. Every number that shapes a decision is a parameter, combat settings can differ per tank class, and bullets are dodged with a tick-by-tick model of the tank's own motion. That model includes the engine's two-tick input delay and an estimate of any added delay, measured from the tank's own response. In 288 even-level lab duels it beat Sentry's planner 82 to 40.
- [The league evolution](season5/evolve.js) is a cross-entropy search over 71 of those numbers. Each generation, 40 variants play the same seeds and seats against six fixed players and up to four of Vanguard's own earlier champions. A quarter of the games start at level 30 or 45 so that late-game settings are exercised. It ran 97 generations and 136,000 games. The frozen player is generation 96, in [models/vanguard.json](models/vanguard.json).
- What the search changed, in the chosen generation: it attacks with almost no edge (the threshold went from 0.25 to 0.01) but asks for 0.38 more at level 1, fading out by level 18, which removes the pointless low-level standoffs. It closes in when ahead, shoots back during a retreat only inside 468 px instead of 700, farms through weaker rivals more readily, and gives Twin shots about twice the lead.

### Results on fresh seeds

Seed ranges are new: 95001+ selection, 96001+ final, 97001+ verification, 99001+ and 100001+ for two confirmation stages. Players were frozen before each stage and every seed is played from both seats. Wins / losses / draws.

| Selection, 16 seeds, 128 games each | Result | Score | First to 1,000 shape XP |
| --- | --- | --- | --- |
| Champion96, evolved rules at generation 96 | 100 / 6 / 22 | 0.648 | 57/128 |
| Captain72, learned gate on generation 72 | 97 / 7 / 24 | 0.648 | 78/128 |
| Captain, learned gate on its training skills (generation 56) | 98 / 7 / 23 | 0.637 | 84/128 |
| Champion72, evolved rules at generation 72 | 83 / 17 / 28 | 0.461 | 56/128 |
| Base, Vanguard before any search | 53 / 22 / 53 | 0.090 | 41/128 |

The top two tied exactly. The code committed beforehand takes list order, so the evolved rules went forward as Vanguard. The generation that looked best on training seeds, 72, was the weaker one here.

| Final comparison, seeds 96001+ | Vanguard | Commander | First to 1,000 shape XP |
| --- | --- | --- | --- |
| Small · vs Relay | 69 / 1 / 2 | 55 / 8 / 9 | 13/72 vs 19/72 |
| Small · vs Legacy | 71 / 0 / 1 | 59 / 2 / 11 | 15/72 vs 17/72 |
| Small · vs Opening | 68 / 0 / 4 | 55 / 4 / 13 | 16/72 vs 26/72 |
| Small · vs Sentry | 40 / 5 / 27 | 14 / 15 / 43 | 46/72 vs 34/72 |
| Small · vs Rusher | 61 / 10 / 1 | 45 / 16 / 11 | 23/72 vs 25/72 |
| Full · vs Relay | 20 / 0 / 0 | 16 / 1 / 3 | 9/20 vs 10/20 |
| Full · vs Sentry | 6 / 2 / 12 | 0 / 0 / 20 | 10/20 vs 10/20 |
| Small · head to head | 32 / 8 / 32 | | 43/72 |
| Full · head to head | 7 / 4 / 9 | | 9/20 |

Against the same opponents on the same seeds, Vanguard's score per seed minus Commander's was **+0.31 [+0.22, +0.39]** on the small map (36 seeds) and **+0.23 [+0.05, +0.47]** on the full map (10 seeds). Head to head it was +0.33 [+0.19, +0.49] and +0.15 [-0.20, +0.50]. The rule, written before these seeds were played: clearly better against the same opponents on the small map, not behind head to head on either map, and no step back on the full map.

| Independent verification, seeds 97001+ | Result |
| --- | --- |
| Vanguard vs Commander, small map, 36 seeds | 32 / 8 / 32, score +0.33 [+0.17, +0.49] |
| Vanguard vs Commander, full map, 10 seeds | 4 / 2 / 14, score +0.10 [-0.15, +0.35] |
| Vanguard vs Relay, 12 seeds | 24 / 0 / 0 |
| vs Charger, unseen, closes to point-blank | Vanguard 21 / 2 / 1 · Commander 9 / 15 / 0 |
| vs Sniper, unseen, holds long range | Vanguard 21 / 0 / 3 · Commander 11 / 0 / 13 |
| vs Hunter, unseen, Sentry with no patience | Vanguard 12 / 4 / 8 · Commander 5 / 5 / 14 |
| Vanguard vs the unsearched Base, 12 seeds | 10 / 1 / 13 |

[A best-response probe](season5/exploit.js) then searched Relay's family of opponents for the one that does best against Vanguard, over 5,856 games. On fresh seeds that opponent went 6 / 36 / 6 against Vanguard and 13 / 28 / 7 against Commander. This says how a tuned opponent of that one kind does. It does not show Vanguard cannot be beaten.

### What reinforcement learning did and did not do

- **Learning the fight did not work.** Gunner is a network that replaces the scripted fighter's movement intent and aim choice during an attack, cloned from it with 100% agreement. PPO self-play left its checks flat over 81 iterations with a choice every 2 ticks. With a choice every 6 ticks the clone started behind the scripted fighter and drifted back to about level over 102 iterations, which proves nothing either way. [Policy iteration with paired rollouts](season5/iterate.js), which replays a duel from the identical moment with one choice changed, made it worse every round: 15 / 8 / 41, then 5 / 18 / 41, then 0 / 23 / 41 against the scripted fighter.
- **Why.** [An offline test](season5/signal.js) fitted a network to predict each option's measured gain on 11,814 replayed fight moments. On held-out moments its predictions correlated 0.02 with the measurements and ordered pairs of options correctly 50.8% of the time. One choice moves the next 3.6 seconds by about 0.01 of a health bar against a spread of 0.28. The scripted aim was the best aim option on average.
- **Learning when to fight did work, up to a point.** [Captain](season5/captain.js) picks one of Vanguard's skills every 15 ticks. It was cloned from the evolved rules with 97.7% agreement and trained for 201 iterations and 48,240 games. In sampled play it came to beat the rules it was cloned from about two to one. On selection seeds the learned gate turned generation 72 from 83 / 17 / 28 into 97 / 7 / 24.
- **But it is not better than Vanguard.** Verification hinted that it was: the learned gate went 44 / 1 / 27 against Commander and beat Vanguard 11 to 4. That was not what verification was set up to answer, so it was tested on new seeds under a rule committed first. Head to head Captain went 17 / 19 / 36 on the small map and 3 / 3 / 14 on the full map. Against the same opponents it was level on the small map, +0.03 [-0.07, +0.14], and worse on the full map, -0.23 [-0.47, -0.03]. What does repeat: Captain beats Commander more often (40 / 3 / 29 against Vanguard's 31 / 4 / 37) and reaches 1,000 shape XP first far more often (37 against 10 of 72 games when each plays Relay).
- **A second try came closer.** The first Captain had trained only on the small map, on generation 56's skills. [Captain2](models/captain2.json) was retrained on Vanguard's own skills with medium and full maps in training, for 171 iterations and 41,040 games, and judged on seeds 100001+ by the same rule, committed before training finished. It is no longer behind anywhere: head to head 18 / 13 / 41 on the small map and 3 / 1 / 16 on the full map, and +0.08 [-0.01, +0.16] and +0.03 [-0.17, +0.20] against the same opponents. Across its four small-map opponents it lost 10 of 288 games where Vanguard lost 27, and against Commander it went 40 / 0 / 32. The rule asks for a clear head-to-head win and that interval is +0.07 [-0.10, +0.22], so Vanguard stays the pick. Captain2 may well be the better player. That is a lead, not a result. Try it with `npm run play -- 98001 small captain2`.
- **A flaw found on the way.** Commander's training in Series 04 drifted toward random choices. The cause was a value loss sharing layers with a freshly cloned, very sharp policy. With a separate critic network the entropy holds steady. Both Series 05 networks use one.

### Farming

- Alone on the small map, [a farming search](season5/farm.js) raised XP at three minutes from 7,557 to 9,837 on 24 held-back seeds. Inside the evolved player those numbers made no clear difference in contested games, so the evolution's search was only widened toward them.
- Alone on the full map, the median time to a completed Penta Shot fell from 10:39 to 7:22 on 12 held-back seeds, mostly by taking movement speed early. In contested games that trades early knockouts for levels, so it is kept as a separate player, [Farmer](models/vanguard-farmer.json). On fresh full-map seeds against Relay: Vanguard 11 / 0 / 1 with 0 of 12 Penta Shots, Farmer 9 / 0 / 3 with 5 of 12 Penta Shots. Against Commander: Vanguard 2 / 2 / 8 with 2 of 12 Penta Shots, Farmer 0 / 0 / 12 with 12 of 12 Penta Shots.

### What this does not show

- Everything ran in the local simulator. There is no measured link to live play and no claim of optimal play.
- Against Sentry most games are still draws, 40 / 5 / 27 on the small map. Two cautious players often cannot finish each other. Head to head with Commander on the full map the interval includes zero.
- Most games still end by knockout before level 45. Vanguard completed Penta Shot in 12 of 492 final games.
- The chosen generation was picked by rank on 16 seeds after an exact tie. Part of that is luck. The later stages were untouched by it.
- The probe covers one family of opponents. The full-map panels use 10 seeds and their intervals are wide.

### Reproduce

Series 05 ran 304,676 games and 912 million ticks, almost all on training seeds. The five evaluation stages used 3,696 games. The overnight run used 16 workers by permission. The default is still five.

```sh
S4_MAX_WORKERS=16 S4_WORKERS=16 node season5/evolve.js 97 --fresh
node season5/farm.js 50 && node season5/farm.js 26 full
cp models/captain-skills.json runs/s5/captain-skills.json   # the generation-56 skills Captain trained on
node season5/spar.js captain 201 --fresh
node season5/freeze.js candidates 72 96 captain
node season5/evaluate.js selection runs/s5/cand/Base.json runs/s5/cand/Champion72.json runs/s5/cand/Champion96.json runs/s5/cand/Captain.json runs/s5/cand/Captain72.json
node season5/freeze.js challenger
node season5/evaluate.js final && node season5/evaluate.js verify && node season5/evaluate.js confirm
cp models/vanguard.json runs/s5/captain2-skills.json
node season5/spar.js captain2 171 --fresh && node season5/freeze.js captain2 && node season5/evaluate.js confirm2
node season5/exploit.js models/vanguard.json 15
node season5/publish.js
```

The evaluation stages rerun from tracked files: `models/vanguard.json`, `models/challenger5.json` and the Series 04 players. The training commands restart from scratch and will not land on the same numbers, because the evolution was paused and adjusted several times overnight. Its saved state is `models/vanguard-training.json`, and the exact skill set Captain trained on is `models/captain-skills.json`.

## Simulator

The runner uses esbuild from that lockfile. At build time it replaces one line of the upstream collision grid, which zeroed a 16.8 MB bitset on every tick, with a reset of only the words that were set. Game outcomes are identical, checked by trajectory hashes and by the saved games in the tests, and throughput on 16 workers rose from about 15,000 to 57,000 ticks per second. Set `SIM_EXACT_GRID=1` to run the original code. It compiles trusted local TypeScript in memory and skips the HTTP entry point. Each episode gets fresh module state and a seeded random stream. It captures the server's interval callback and calls it once per step. Other wall-clock timers fail explicitly. Changes to upstream internals such as camera views and timers require rerunning the tests.

## Step a world

```js
import { createEpisode, stressProfile } from './sim/episode.js'

const sim = createEpisode(stressProfile(42, 2))
let frames = sim.observe()
for (let t = 0; t < 250; t++) {
  frames = sim.step(frames.map(frame => frame?.alive ? { dx: 1, aimX: 1, fire: true } : {}))
  if (frames.some(frame => frame && !frame.alive)) break
}
console.log(sim.profile, frames.map(f => f?.score))
```

- Create a new episode to reset. The FFA lobby countdown is skipped. Two server ticks handle spawn and camera initialization before step zero. Each step advances 40 ms. No reward, automatic reset or opponent policy is imposed.
- Send one complete action per player each tick. Movement uses dx and dy in {-1, 0, 1}, positive right and down. Aim uses aimX and aimY in [-1, 1] relative to the last delivered viewport. Buttons fire and alternate are booleans. Optional stat and tank IDs go through normal upgrade checks. Omitted controls are neutral.
- Give each policy only its own returned frame. Before the first delivery its frame is null and commands are ignored. With jitter, frames can repeat or skip ticks. Input packets arriving together use upstream coalescing. Delays are whole ticks. Each direction gets independent uniform integer jitter, clamped to preserve order and prevent early delivery before send.
- Frames use a nominal 1920 × 1080 viewport with a centered origin. They approximate visible objects with rounded positions, sizes, sides and observer-specific colors. They omit child decorations, barrels, map and scoreboard. These are structured features, with no pixel rendering, interpolation or occlusion model. Never feed audit() or the episode profile to a policy. They contain privileged diagnostics.

## Stress assumptions

createEpisode() defaults to a single player, arena side 22300, 1000 shapes, seed 1, zero added delay and unchanged tank definitions. Override players, side, shapes, seed, inputTicks, viewTicks, jitterTicks, movementScale, reloadScale, projectileSpeedScale or damageScale. Scales multiply the corresponding standard tank or barrel definition fields. Larger reloadScale means slower firing.

stressProfile(seed, players) is a synthetic starting distribution. It samples a side length proportional to the square root of population at reset, roughly constant shape density, 0–3 ticks of delay per direction, 0–1 tick jitter and independent ±5% definition changes. These are engineering choices. Arena size stays fixed within an episode. Save sim.profile for replay and reserve unseen seeds and parameter ranges for evaluation.

## Measure trajectory differences

```sh
mkdir -p runs
node sim/probe.js turn > runs/turn.json
node sim/probe.js turn '{"inputTicks":1,"viewTicks":1}' runs/turn.json
```

The first command after mkdir records a local baseline. The second compares two **local** conditions. The default seed places a fresh player in open space. Probes force one player, zero shapes and side 22300. Each starts from rest and lasts two seconds.

| Probe | First second | Second second |
| --- | --- | --- |
| coast | Hold right | Release |
| turn | Hold right | Hold down only |
| recoil | Aim right and fire | Keep aiming right and release fire |

For independent measurements, use an authorized recording with a visible input timestamp, constant zoom, no collisions, no upgrades and no border contact. Measure displacement against the background grid from input onset. Reverse the sign of grid travel and divide by the initial body radius in pixels. Positive x points right and positive y down. Save a JSON object with name, units set to "body-radii", and samples containing ms, x, y as in runs/turn.json. Use strictly increasing timestamps from 0 to 2000 ms, ideally covering both seconds. Pass this file as the final argument.

The comparison interpolates simulated coordinates at each supplied timestamp and reports RMS, peak and final sampled Euclidean error. It does not shift time to hide latency. Sparse references can miss peaks. Repeat trials on separate recordings and keep evaluation data separate from any tuning. Even perfect agreement in these three probes says nothing about drone behavior, opponent strategy, spawn distributions or all matchups.

## Penta Lab • Experiment 01

Historical snapshot. The original pooled training runner carried an enemy targeting timer across games. Its farming outcomes can depend on previous jobs. The current worker resets that timer. Use paired reruns with the fixed engine for comparisons. The combat arena contains no AI crashers.

Run `npm run dashboard` and open [the Series 01 archive](http://127.0.0.1:8765/series1.html). It displays the saved experiment. The idle label describes this static snapshot. Each matrix cell compares the row generation against the column generation on eight held-out seeds, swapping seats on each seed. A draw gets half a point. The standard and stress splits use different seeds. The small samples are descriptive.

Use the trained controller locally from the rikhil folder with Node ESM.

```js
import { readFileSync } from 'node:fs'
import { createEpisode } from './sim/episode.js'
import { createPenta } from './duel/progression.js'

const weights = JSON.parse(readFileSync('models/penta.json'))
const sim = createEpisode({ seed: 63000, players: 2, side: 7000, shapes: 100 })
const policies = [createPenta(weights), createPenta()]
let frames = sim.observe()
for (let t = 0; t < 4500; t++) {
  frames = sim.step(policies.map((act,i) => act(frames[i])))
  if (frames.some(f => f && !f.alive)) break
}
console.table(frames.map(({level,score,alive}) => ({level,score,alive})))
```

The controller uses hand-designed features with parameters tuned by cross-entropy policy search. It routes between exploration, shape farming and fighting. It receives rounded arena-relative grid coordinates in addition to the structured camera frame. This assumes reliable localization. Recreate the controller for each life. Only the evaluator reads privileged health and telemetry.

1. `node duel/train.js runs/penta 14` trains the combat expert. Every generation tests 16 candidates on six seeds in both seats against the current mean, historical policies and new samples. Starts are level 45 in a small arena without shapes. Reward includes knockout, speed and health difference. Training stops at 300 ticks. The evaluator uses 900.
2. `node duel/farm-train.js runs/penta` tunes targeting, exploration and engagement with the combat expert frozen. Ten rounds of 12 candidates on four seeds start at level 1 with normal XP, a 7,000-unit arena, 100 shapes and a 1,050-tick horizon. Fitness includes score, health, survival, approximate grid coverage and relative performance. Most training lives end before late upgrades. The route is Basic → Twin → Triple Shot → Penta Shot. The final stat allocation in server order is 7/7/7/7/5/0/0/0.
3. The saved checkpoints are models/combat.json and models/farming.json. To publish a new experiment locally, copy the corresponding checkpoint.json and farm.json from the run folder to those paths and run `node duel/eval.js`. This replaces the saved model and dashboard metrics. `npm run bench` checks two other parameter settings on fresh seeds. The workers default to at most five. The pooled engines support one active match per worker.
4. `node duel/record.js` verifies three selected evaluation outcomes and writes spectator traces in runs/. `python3 duel/export.py` encodes them one at a time with FFmpeg, NumPy, Pillow and macOS fonts. The episodes are plots of simulated movement with synthesized audio. Episode 1 samples every sixth tick. Episodes 2 and 3 show every tick. They are selected examples, not a measure of the win rate.

### Research notes

- [AlphaStar](https://deepmind.google/blog/alphastar-grandmaster-level-in-starcraft-ii-using-multi-agent-reinforcement-learning/) motivates testing a league of historical opponents. The next experiment should reward exposing defensive stalemates and check the resulting policies against old opponents.
- [ScaleMoE, ICML 2026](https://proceedings.mlr.press/v306/ma26an.html) studies expert routing in actor-critic networks. Here the gate is a simple learned distance threshold with explicit rules. A fair comparison would give a learned router and a shared controller the same number of simulation steps.
- [Go-Explore](https://arxiv.org/abs/2004.12919) suggests archiving promising trajectories. The current novelty bonus counts approximate visited cells. A future archive could preserve rare level 30 starts and test whether reaching 45 becomes more reliable. Keep level 1 evaluation separate to catch regressions.
- The [Clay Mathematics Institute update](https://www.claymath.org/news/millennium-prize-problems-update/) distinguishes a formal verification announcement from rigorous human understanding. Here deterministic replay checks validate individual trajectories. Even perfect replay agreement provides no proof of optimal play.
