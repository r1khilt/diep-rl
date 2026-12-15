#!/usr/bin/env bash
# Run from rikhil/ using Node and a CPU Torch environment.
set -euo pipefail
export S4_MAX_WORKERS="${S4_MAX_WORKERS:-3}"
python_bin="${PYTHON:-python3}"
name=glint-full
base="runs/s7/$name"
cfg="$base-in.json"
node season7/glint/config.js "$name-in" 1385000000 4096 1500
parts=()
for ((a=0;a<4096;a+=512)); do
  node season7/glint/shard.js "$name-$a" "$cfg" "$a" 512
  parts+=("$base-$a.json")
done
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 "$python_bin" -B season7/glint/learn.py \
  "$name-fit" "$cfg" "${parts[@]}" --threads 2 --batch 1024
node season7/glint/diagnose.js "$name-training" "$base-fit.json" "${parts[@]}"
modes=standard,open,lag,arrival,burst,half,loss,uneven
ids=Relay,Glint,Aim,Bound,Bearing,Pilot
node season7/glint/evaluate.js "$name-known" "$cfg" "$base-fit.json" 1386000000 \
  16 1500 "$modes" Ranger "$ids"
node season7/glint/evaluate.js "$name-confirm" "$cfg" "$base-fit.json" 1387000000 \
  8 1500 "$modes" Sprint,Distant,Durable,Orbiting "$ids"
node season7/glint/evaluate.js "$name-near" "$cfg" "$base-fit.json" 1388000000 \
  6 1500 standard,open,lag,arrival,burst,half Assassin,Stalker,Sniper,Predator,Hunter Relay,Aim,Pilot
