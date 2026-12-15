# Haven 2

Haven 2 is a playable Spread Shot policy. It keeps [Windrose](../windrose/README.md) as its base, including its recurrent tactic selection. [Compass](../compass/README.md) chooses a forecast when the aim commands first disagree. [Align](../gust/README.md) adjusts aim on uneven feeds. [Rudder](../rudder/README.md) changes movement when it sees a particular pattern of incoming shots. All three see only the delivered frames and the public arena size.

Run `npm run duel -- 1791400000 Hunter standard 0 60 Haven2` from `rikhil/` to replay a loss to Hunter. Run `npm run arena` to play against **Haven 2**. The [comparison tool](http://127.0.0.1:8765/studies.html?study=haven2) displays every paired outcome.

## What changed

The first version, Sirocco, enabled all three components. A complete 2 × 2 × 2 experiment used 256 games per combination against Triplet, Twin, Penta Shot and Factory. Sirocco scored 86.52% against Windrose's 78.32%. Compass and Align helped less together than the sum of their individual effects. The estimated interaction was −5.27 percentage points, with a paired 95% interval of −8.98 to −1.66.

Two failures shaped the released policy.

* Against seven other Spread Shot pilots under irregular delivery, Sirocco scored 52.95% versus Windrose's 61.88%. Haven stops applying Align after a visible fan pattern, retaining the earlier specialist even if sight is lost. It scored 62.68%, a difference of +0.80 points from Windrose with an interval of −0.98 to +2.63. These seven pilots were separate from the four used to design the check.
* On the sibling simulator's native camera, Sirocco scored 83.33% versus 85.31%, averaging each of ten classes equally. That camera delivers a frame every two ticks. Haven 2 keeps the previous aim and movement for histories consistent with that cadence. On twelve different pilots and two camera protocols all 480 paired game records, including duration, matched Windrose exactly. This protects the old behavior without demonstrating a gain on the sibling engine.

## Alternate roster

One policy per legal class, using Wild opening 2 except for Facets in the Spread Shot mirror. Five starts per opponent and setting, both seats, 1,500 ticks per game. The runs share the policies and opponents and have disjoint seeds. Scores count wins plus half of draws. The intervals resample paired starts within each opponent and setting 4,000 times. They quantify uncertainty over starts for these particular rivals.

| Camera and environment | Games per bot | Windrose | Haven 2 | Difference |
| --- | ---: | ---: | ---: | ---: |
| Five irregular feeds | 2,400 | 82.10% | 92.31% | +10.21 pp |
| Five full-rate settings | 2,400 | 94.13% | 94.56% | +0.44 pp |
| Four regular two-tick feeds | 1,920 | 93.41% | 93.41% | 0 pp |
| All 14 settings | 6,720 | 89.63% | **93.43%** | **+3.80 pp** |

Haven 2 won 6,217, lost 380 and drew 123. Windrose won 5,952, lost 626 and drew 142. The paired 95% interval was +3.39 to +4.24 points. Haven 2 converted 291 losses to wins and turned 50 wins into losses. The weakest matchup was Facets with a 50.71% score for both controllers. Skimmer, Destroyer, Sniper and Overlord each slipped by one or two score points out of 140.

The [timing run](cost.json) replays 7,848 frames seven times on arm64 macOS. Median CPU cost was 81.83 microseconds per frame for Haven 2 and 77.86 for Windrose. The 99th percentile wall time for Haven 2 was 433.58 microseconds. Hardware and concurrent load affect these measurements.

## Reproduce

From `rikhil/`, check the stored measurements, reconstruct [the checkpoint](../../models/haven2.json) and replay both seats of changed games.

```sh
node season7/sirocco/analyze.js quick
node season7/sirocco/analyze.js hold
node season7/sirocco/away.js report
node season7/sirocco/sample.js report
node season7/sirocco/release.js export
node --test test/sirocco.test.js test/studies.test.js
```

For a new run in a checkout without matching raw outputs in `runs/s7/`, run

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2
node season7/sirocco/recipe.js run smoke quick shelter hold
node season7/sirocco/away.js run
node season7/sirocco/sample.js run
node season7/sirocco/recipe.js run alternate steady
node season7/sirocco/cost.js
node season7/sirocco/release.js export
```

The eight panels account for 26,496 simulator games. Timing passes and replay checks are excluded. These development measurements do not predict results against live players.

## Independent component checks

The first guarded controller, Haven, scored 94.48% on the [fixed roster](http://127.0.0.1:8765/studies.html?study=haven), compared with 93.99% for Navigation and 93.48% for Windrose. Each played 13,440 games. The paired gain over Windrose was +1.00 point [0.76, 1.25]. Haven and Haven 2 have different timing choices. Keep this comparison separate from the alternate roster above.

In a follow-up against five pilots per class for Triplet, Penta Shot, Machine Gun and Twin, the unguarded two-tick behavior helped in the primary simulator. With 1,600 games each, Haven scored 96.34%, HavenTiming 95.63% and Haven 2 93.63%. Windrose and Haven 2 had identical records. The largest effect was against Triplet, where Haven won 395/400 and Windrose won 333/400. The same comparison cost Haven five percentage points against Penta Shot. Preserving Windrose's behavior on all regular two-tick histories involves a tradeoff.

### Adding Sextile

[Haven3](extension.js) is an experimental weight combination. It activates [Sextile](../sextile/README.md) after a Rocketeer detection. On the original Rocketeer and six mutations, it scored 94.52% versus 92.14% for Haven 2 in 1,960 games per player. The paired 95% interval on the +2.37 point difference was +1.17 to +3.62. In 940 games per arm against the other 47 classes, every recorded duration, health value and result matched. A few regular settings, including center and physics, had negative point estimates on Rocketeer.

The [next experiment](http://127.0.0.1:8765/studies.html?study=selective) added Variable, which requires an interruption of the regular camera timing before it allows the response. Seven new mutations played all 14 settings, 1,764 games per arm. Haven 2 scored 94.78%, unrestricted Haven3 95.66% and Variable 95.58%. Variable improved the score by 0.79 points [0.11, 1.47] over Haven 2. Its score difference from unrestricted Haven3 was −0.09 points [−0.85, 0.71]. All records on the nine regular settings matched Haven 2. These checks support a narrow intervention on irregular frames. No superiority over the unrestricted controller was established.

```sh
S4_MAX_WORKERS=2 node season7/sirocco/recipe.js run breadth rhythm
S4_MAX_WORKERS=2 node season7/sirocco/extension.js run exhaust offclass selective
node --test --test-concurrency=1 test/sirocco-extension.test.js
```

## Larger confirmation

The playable [Haven 2 on the fixed roster](http://127.0.0.1:8765/studies.html?study=havengeneral) won 15,072, lost 790 and drew 266 games. Windrose won 14,843, lost 954 and drew 331. **The score improved by 1.22 percentage points [0.99, 1.44].** There were 294 conversions from loss to win and 128 from win to loss. The opponents were familiar. The 8,064 layout seeds were new and each was played in both seats.

| Settings | Games each | Haven 2 | Windrose |
|---|---:|---:|---:|
| Five irregular feeds | 5,760 | 93.38% | 90.23% |
| Five full-rate settings | 5,760 | 94.16% | 93.90% |
| Four steady two-tick feeds | 4,608 | 95.55% | 95.55% |
| Combined | 16,128 | 94.28% | 93.06% |

The gain was concentrated against Triplet, Tank and Spike. The point estimates were negative for Streamliner, Predator and Spread Shot. These per-class differences are exploratory.

On [32 changed pilots](http://127.0.0.1:8765/studies.html?study=havenshift), four variants of each of eight classes, Haven 2 scored 93.91% compared with 90.00% for Windrose. Across 8,064 games per controller the paired improvement was +3.91 points [3.44, 4.38]. The eight classes are Triplet, Twin, Penta Shot, Auto 5, Tank, Machine Gun, Rocketeer and Gunner. These are narrower conditions than the 48-class comparison.

On [twelve Twin and Triplet pilots](http://127.0.0.1:8765/studies.html?study=havenfactorial), Sirocco scored 95.05% versus Windrose’s 87.19% in 4,032 games per arm. The Compass × Align interaction was again negative at −3.26 points [−3.94, −2.57]. On the separate [five-arm field test](http://127.0.0.1:8765/studies.html?study=havenfield), Tailwind scored 94.16%, Sirocco 94.08%, Navigation 93.45%, Rudder 93.06% and Windrose 92.93%. Small differences between leading combinations are inconclusive.

The [two-tick replication](http://127.0.0.1:8765/studies.html?study=cadence) compared HavenTiming with Haven 2 against eighteen pilots. Enabling Rudder changed the result of 229 of 4,032 games for a net +0.12 points [−0.60, 0.86]. On a separate set of eighteen pilots in the sibling engine it changed the mean by −1.60 points [−3.68, 0.35] under each protocol. The two protocols share starting positions. This leaves the two-tick guard in place.

```sh
node season7/sirocco/analyze.js general
node season7/sirocco/analyze.js shift
node season7/sirocco/analyze.js factorial
node season7/sirocco/analyze.js field
node season7/sirocco/cadence.js report sibling
node --test --test-concurrency=1 test/sirocco-confirm.test.js
```

To regenerate the new comparisons from fresh output paths run

```sh
export S4_MAX_WORKERS=2 S4_WORKERS=2
node season7/sirocco/recipe.js run general shift factorial field
node season7/sirocco/cadence.js run cadence
node season7/sirocco/cadence.js run sibling
```
