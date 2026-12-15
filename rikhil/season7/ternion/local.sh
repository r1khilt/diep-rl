#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TORCH_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 CUDA_VISIBLE_DEVICES=""
run_ternion(){ node --single-threaded --single-threaded-gc --v8-pool-size=1 "$@"; }
run_ternion season7/ternion/probe.js
run_ternion season7/ternion/study.js
run_ternion season7/ternion/extra.js
run_ternion season7/ternion/collect.js
run_ternion season7/ternion/fit.js
run_ternion season7/ternion/confirm.js counter transfer timing gate stable
run_ternion season7/ternion/report.js
run_ternion season7/ternion/cost.js
run_ternion --test --test-concurrency=1 test/ternion.test.js
