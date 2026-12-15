#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
run_lagoon(){ node --single-threaded-gc --v8-pool-size=1 "$@"; }
run_lagoon season7/lagoon/run.js screen
run_lagoon season7/lagoon/select.js rank
run_lagoon season7/lagoon/run.js adapt
run_lagoon season7/lagoon/select.js freeze
run_lagoon season7/lagoon/run.js repeat
run_lagoon season7/lagoon/league.js
run_lagoon season7/lagoon/report.js screen adapt repeat league
run_lagoon season7/lagoon/cost.js
run_lagoon --test --test-concurrency=1 season7/lagoon/lagoon.test.js
