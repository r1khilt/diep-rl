#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TORCH_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 CUDA_VISIBLE_DEVICES=""
run_azimuth(){ node --single-threaded --single-threaded-gc --v8-pool-size=1 "$@"; }
for stage in bench scout move gear fast refine spring; do
 run_azimuth "season7/meridian/azimuth/$stage.js"
done
run_azimuth season7/meridian/azimuth/confirm.js repeat general
run_azimuth season7/meridian/azimuth/report.js
run_azimuth season7/meridian/azimuth/cost.js
run_azimuth --test --test-concurrency=1 test/meridian-azimuth.test.js
