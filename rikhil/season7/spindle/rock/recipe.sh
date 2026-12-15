#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
rock_node() {
  script=$1
  shift
  node --v8-pool-size=1 --single-threaded-gc "season7/spindle/rock/$script" "$@"
}
rock_node run.js screen full search freeze repeat novel stock control ablate
rock_node report.js
rock_node cost.js
