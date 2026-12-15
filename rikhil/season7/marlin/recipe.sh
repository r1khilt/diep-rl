#!/bin/sh
# Run from rikhil/ with the simulation dependencies built.
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
marlin_node() {
  script=$1
  shift
  node --single-threaded-gc --v8-pool-size=1 "season7/marlin/$script" "$@"
}
for stage in screen aim press rush wake scout mix fence; do
  marlin_node run.js "$stage"
done
marlin_node fit.js
marlin_node run.js select
marlin_node freeze.js
for stage in novel kite fresh; do
  marlin_node run.js "$stage"
done
marlin_node cost.js
marlin_node run.js fan
marlin_node report.js screen aim press rush wake scout mix fence select novel kite fresh fan
marlin_node archive.js export
