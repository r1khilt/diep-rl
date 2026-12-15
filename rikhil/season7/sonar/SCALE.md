# Independent Sonar replication

The pilot is frozen. Raw collection, training outputs and evaluation use
separate names. From rikhil/ run the following in order.

```sh
S4_MAX_WORKERS=3 node season7/sonar/scale.js
runs/s7/torch-env/bin/python -B season7/sonar/fit.py scale
cp runs/s7/sonar-scale-{fixture,full,mean,frame,training}.json season7/sonar/
node season7/sonar/packet.js
node --test test/sonar.test.js
```

The 8,192 short collection episodes use seeds 1423000000–1423004095
in both seats. The label map, optimizer, initial weights, architecture,
training epochs and decision thresholds match the pilot. The SHA-256
in the training summary covers the ordered examples, excluding timing.
The model fixture contains one training trace for runtime parity checks.

The four evaluation inputs contain all models and tactics. No runtime
policy reads outside the static package and inputs are required. The
following local smoke test uses a fresh package directory.

```sh
S7_STANDALONE=1 node season7/cloud/pack.js cloud-sonar-smoke sonar/shard runs/s7/sonar-scale-smoke-in.json
(cd runs/s7/cloud-sonar-smoke && S4_MAX_WORKERS=3 node season7/sonar/shard.js sonar-local-smoke runs/s7/sonar-scale-smoke-in.json)
S7_STANDALONE=1 node season7/cloud/pack.js cloud-sonar-scale sonar/shard runs/s7/sonar-scale-[0-3]-in.json
```

For shard i from 0 through 3 use entry `sonar/shard`, name
`sonar-scale-i` and argument `runs/s7/sonar-scale-i-in.json`, replacing
i with its decimal value. Dedicated workers allow up to 14 CPUs with
S4_DEDICATED=1 and S4_MAX_WORKERS set by the launcher. Local default
and cap are three. Each shard tests all six policies on the same 512
starts and both seats for 6,144 games. Each condition and opponent
appears in every shard. Across shards the 2,048 start seeds span
1424000000–1424002047. The small package smoke uses two separate
starts beginning at 1425000000 and a 90-tick limit.

Once all four results are available, run `node season7/sonar/merge.js`.
The merger also accepts four alternative output tags in shard order.
It checks input hashes and dimensions and saves the complete paired
panel under runs/s7/sonar-scale-panel.json. Run the merge against
the exact model files used to prepare the inputs.

## Result

The [four archived shards](replication.json) cover 24,576 games,
9,359,352 ticks and 2,048 starts in both seats. There were 4,096 games
per actor. Sonar finished with 3,643 wins, 246 losses and 207 draws.
Its score of 91.47% trailed the single-frame control's 92.00%. The
difference was −0.54 percentage points [−0.85, −0.24]. Against mean
pooling, the difference was +0.07 [−0.02, +0.20]. Against Facets it
was +0.66 [+0.37, +0.96]. Resampling keeps seats together within
each opponent and condition. These controls do not justify adding
Sonar's temporal attention to the deployed bot.

Run `node --test test/sonar.test.js` to verify the archived comparison
without generating new games.
