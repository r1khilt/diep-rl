#!/bin/sh
set -eu
export S4_MAX_WORKERS=1 S4_WORKERS=1
school_node() {
  script=$1
  shift
  node --v8-pool-size=1 --single-threaded-gc "season7/school/$script" "$@"
}
for stage in gear aim orbit; do
  school_node run.js "$stage"
done
school_node fit.js
school_node evaluate.js select freeze fresh altered ablate
school_node report.js
school_node cost.js
