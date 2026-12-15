#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
run_whorl(){ node --single-threaded-gc --v8-pool-size=1 "$@"; }
run_whorl season7/whorl/run.js screen fit freeze repeat novel stock control ablate
run_whorl season7/whorl/report.js
run_whorl season7/whorl/cost.js
run_whorl --test --test-concurrency=1 test/whorl.test.js
