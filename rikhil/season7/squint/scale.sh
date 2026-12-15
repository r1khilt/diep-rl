#!/usr/bin/env bash
# Run from rikhil/. Use a dedicated output prefix and disjoint start blocks.
set -euo pipefail
export S4_MAX_WORKERS="${S4_MAX_WORKERS:-3}"
python_bin="${PYTHON:-python3}"
name=squint-full
base="runs/s7/$name"
cfg="$base-in.json"
node season7/squint/config.js "$name-in" 1281000000 4096 1050
parts=()
for ((a=0;a<4096;a+=512)); do
  node season7/squint/shard.js "$name-$a" "$cfg" "$a" 512
  parts+=("$base-$a.json")
done
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 "$python_bin" -B season7/squint/learn.py \
  "$name-fit" "$cfg" "${parts[@]}" --threads 2 --batch 1024
node season7/squint/diagnose.js "$name-training" "$base-fit.json" "${parts[@]}"
node season7/squint/evaluate.js "$name-confirm" "$cfg" "$base-fit.json" 1286000000 \
  12 1500 half,short,jitter,burst,fixed,loss,uneven,sparse Blend,Apex,Duelist,Echo Squint,Coast,Pure,Pilot
