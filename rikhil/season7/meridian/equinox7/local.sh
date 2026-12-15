#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TORCH_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 CUDA_VISIBLE_DEVICES=""
equinox_node(){ node --single-threaded --single-threaded-gc --v8-pool-size=1 "$@"; }
for stage in bench screen variants trace boxscreen cross feeds factory clear shell wings; do
 equinox_node "season7/meridian/equinox7/$stage.js"
done
equinox_node season7/meridian/equinox7/confirm.js repeat transfer delay other mirror half
equinox_node season7/meridian/equinox7/report.js
equinox_node season7/meridian/equinox7/cost.js
equinox_node --test --test-concurrency=1 test/equinox7.test.js
