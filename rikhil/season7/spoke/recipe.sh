#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
spoke_node() {
  script=$1
  shift
  node --v8-pool-size=1 --single-threaded-gc "season7/spoke/$script" "$@"
}
spoke_node run.js screen check control weave fit freeze fresh novel opening others guard retest outside lane lock confirm rare transfer protect speed audit isolate radial rapid mirror
spoke_node report.js
spoke_node motion.js
spoke_node cost.js
