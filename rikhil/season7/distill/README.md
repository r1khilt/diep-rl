# Larger teacher comparison

The [Chorus pilot](../chorus/README.md) tested a one-time routing choice
based on the first 65 frames. The larger run keeps all five specialists,
their opening commands, targets and serving code frozen. Every teacher
plays both seats from every start, yielding 72,000 games for 7,200
positions. The 14,400 ordered prefixes are split into eight pieces. A
digest binds each piece to the recipe. Training and evaluation start
ranges are distinct.

The merge checks for a contiguous schedule starting at zero, the expected
opponent, camera mode and seat, record lengths, tick sums and outcomes.
The packed fields preserve all 360 Float32 values per available prefix.
Raw game labels and network input files stay under the ignored runs directory.

From `rikhil/` with PyTorch and the local simulator, run the following in a
fresh output directory. Each shard can run on a separate machine. The
classifier, evaluation and merge write new output paths exclusively.

```sh
for i in 0 1 2 3 4 5 6 7
do
  S4_MAX_WORKERS=5 node season7/distill/shard.js chorus-part$i $((900*i)) 900
done
node season7/distill/merge.js chorus-full 7200 chorus-part0 chorus-part1 chorus-part2 chorus-part3 chorus-part4 chorus-part5 chorus-part6 chorus-part7
python3 -B season7/chorus/train.py runs/s7/chorus-full.jsonl runs/s7/chorus-full-fit.json
CHORUS_WORKERS=5 node season7/chorus/arena.js runs/s7/chorus-full-eval.jsonl 936000000 60 1500 runs/s7/chorus-full-fit.json --independent
node season7/chorus/report.js runs/s7/chorus-full-fit.json runs/s7/chorus-full-eval.jsonl runs/s7/chorus-full-report.json runs/s7/chorus-full-actor.json
```

All eight agents play the same 540 new starts, each assigned to one
opponent and played twice. Having a separate pair per rival gives 1,080
games per agent. Report the training winner as the fixed choice alongside
the learned routes, including the subset of rivals excluded from training.
