#!/bin/sh
# Run from rikhil/. Each stage writes its own local study artifact.
set -eu
ray_node() {
  node --single-threaded --single-threaded-gc "$@"
}
ray_node season7/ray/probe.js
for phase in screen travel
do
  ray_node season7/ray/run.js "$phase"
done
ray_node season7/ray/fit.js
for phase in guide focus chase freeze primary transfer
do
  ray_node season7/ray/study.js "$phase"
done
ray_node season7/ray/cost.js
ray_node season7/ray/pair/run.js screen
ray_node season7/ray/pair/fit.js
ray_node season7/ray/pair/run.js confirm
ray_node season7/ray/pair/run.js cross
ray_node season7/ray/pair/cost.js
ray_node season7/ray/report.js primary transfer pair/confirm pair/cross
ray_node season7/ray/count.js pair/screen pair/confirm pair/cross
ray_node --test --test-concurrency=1 test/ray.test.js
