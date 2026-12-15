#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TORCH_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 CUDA_VISIBLE_DEVICES=""
run_cove(){ node --single-threaded --single-threaded-gc --v8-pool-size=1 "$@"; }
run_cove season7/cove/probe.js
run_cove season7/cove/study.js screen
run_cove season7/cove/evolve.js
run_cove season7/cove/trials.js qualify cross freeze sprint path repeat transfer lighter ablate control
run_cove season7/cove/report.js
run_cove season7/cove/cost.js
run_cove --test --test-concurrency=1 test/cove.test.js
