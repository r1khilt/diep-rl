# Calibrating Skimmer defense under delay

[Summit](../summit/README.md) struggled badly against Skimmer under
constant delay. The firing estimator treated every regular full-rate
camera as if the next command appeared two ticks later. Input and view
delay can add to that interval without causing any gaps between frames.

The new option observes when its first central projectile appears close
to the player. It measures elapsed time since the first received frame.
When that time is three to ten ticks, the measured delay replaces two
ticks in the regular firing estimator. At five or more ticks the adaptive
version also removes an extra movement correction. The pilot has no
access to server time, seed, configured delay or opponent identity.
The correction stops on the first irregular gap. The previous two-tick
sampling and jitter logic stays active on those channels.

A [648-game screen](results.json) with three starts informed two
settings, Reset and Center, and the delay-dependent switch between
them. A fresh check covered two arena layouts, five Skimmer builds,
twelve starts played in both seats, six delivery profiles and five
policies. These 7,200 games include 240 per policy in each profile.
The table uses wins, losses and draws, with half credit per draw.

| Profile | Summit | Adaptive | Change | Paired 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Clean | 228–11–1 | 228–11–1 | 0 | 0 |
| View delayed two ticks | 54–186–0 | 219–19–2 | +69.17 pp | +66.25 to +72.50 |
| Input delayed two ticks | 54–186–0 | 219–19–2 | +69.17 pp | +66.25 to +72.50 |
| Two ticks each way | 46–194–0 | 228–12–0 | +75.83 pp | +72.08 to +80.00 |
| Jitter and burst loss | 126–113–1 | 126–113–1 | 0 | 0 |
| Every second camera, two ticks input delay | 230–10–0 | 230–10–0 | 0 | 0 |

The 12 starts are the independent units. The two layouts, all opponents
and both seats stay together in every resample. Two ticks of input or
view delay produced the same outcomes on this roster. These rows are
related. The combined impairment remains difficult.

[Tempest](../../models/tempest.json) applies the same option to Tidal.
The figures above compare the option on the earlier Summit. A separate
mixed panel checks Tempest against Tidal and includes Quay, Sail, Maple
and Orbit.

```sh
node season7/resync/recipe.js confirm
node season7/transfer/stress-run.js transfer7-resync runs/s7/transfer7-resync-in.json
node season7/transfer/stress-run.js transfer7-resync-test runs/s7/transfer7-resync-test-in.json
node season7/resync/model.js
node season7/cross.js clash-tempest runs/s7/clash-tempest-in.json 632000000 20 1500
node season7/transfer/stress-run.js transfer7-tempest runs/s7/transfer7-tempest-in.json
node season7/resync/report.js
```
