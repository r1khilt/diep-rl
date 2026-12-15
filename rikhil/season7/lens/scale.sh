#!/usr/bin/env bash
# Run inside rikhil/ with NumPy and CPU Torch available.
set -euo pipefail
export S4_MAX_WORKERS="${S4_MAX_WORKERS:-3}"
python_bin="${PYTHON:-python3}"
name=lens-full
base="runs/s7/$name"
cfg="$base-in.json"
node season7/lens/config.js "$name-in" 1315000000 4096 1500
parts=()
for ((a=0;a<4096;a+=512)); do
  node season7/lens/shard.js "$name-$a" "$cfg" "$a" 512
  parts+=("$base-$a.json")
done
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 "$python_bin" -B season7/lens/learn.py \
  "$name-fit" "$cfg" "${parts[@]}" --threads 2 --batch 1024
node season7/lens/diagnose.js "$name-training" "$base-fit.json" "${parts[@]}"
node season7/lens/evaluate.js "$name-known" "$cfg" "$base-fit.json" 1316000000 \
  20 1500 standard,arena,open,physics,lag,arrival Stream,Direct Lens,Coast,Aurora,Intercept
node season7/lens/evaluate.js "$name-confirm" "$cfg" "$base-fit.json" 1317000000 \
  12 1500 standard,arena,open,physics,lag,arrival Drift,Long,Fast,Slow Lens,Coast,Aurora,Intercept
