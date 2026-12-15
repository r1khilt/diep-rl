#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
run_keelson(){ node --single-threaded-gc --v8-pool-size=1 "$@"; }
run_keelson season7/keelson/probe.js
run_keelson season7/keelson/run.js screen train
run_keelson season7/keelson/fit.js
run_keelson season7/keelson/confirm.js repeat layout newpilot
run_keelson season7/keelson/cost.js
run_keelson season7/keelson/report.js
run_keelson --test --test-concurrency=1 test/keelson.test.js
