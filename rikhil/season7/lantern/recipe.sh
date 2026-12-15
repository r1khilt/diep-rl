#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
run_lantern(){ node --single-threaded-gc --v8-pool-size=1 "$@"; }
run_lantern season7/lantern/run.js screen freeze repeat fixed control ablate
run_lantern season7/lantern/report.js
run_lantern season7/lantern/cost.js
run_lantern --test --test-concurrency=1 test/lantern.test.js
