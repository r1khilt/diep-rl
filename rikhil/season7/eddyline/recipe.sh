#!/bin/sh
# From rikhil/. Run one worker at a time.
set -eu
eddyline_run() {
  script="season7/eddyline/$1.js"
  shift
  node --single-threaded --single-threaded-gc "$script" "$@"
}
for phase in probe run evolve first nominate fit
do
  eddyline_run "$phase"
done
eddyline_run validate primary transfer helios
eddyline_run cost
eddyline_run ablate
eddyline_run report first primary transfer helios
eddyline_run count ablate
node --single-threaded --single-threaded-gc --test --test-concurrency=1 test/eddyline.test.js
