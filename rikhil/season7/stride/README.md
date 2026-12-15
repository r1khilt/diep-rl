# Does Dual 5 benefit from fewer updates?

The [original mirror trial](../gyre/README.md) showed a large improvement on a two-tick camera. Here the camera delivers every frame. When it recognizes a mirror, the controller runs the existing regular specialist as usual. A second specialist sees either the even or odd frames, relative to its first observation, and holds its last answer between updates. The mixed arms take just movement or just aim and fire from that slower specialist. Continuous transfers the same movement settings at full frequency. A gap permanently switches back to the full-rate controller.

The [initial comparison](http://127.0.0.1:8765/studies.html?study=stridefirst) covers four pilots, three settings and two starts per opponent and setting with both seats. The same 48 games per arm produce the following development outcomes.

| Player | Wins / losses / draws | Score |
| --- | ---: | ---: |
| Rapid 5 | 8 / 2 / 38 | 56.25% |
| Dual 5 | 5 / 3 / 40 | 52.08% |
| Even | 0 / 34 / 14 | 14.58% |
| Odd | 0 / 48 / 0 | 0% |
| Motion | 9 / 8 / 31 | 51.04% |
| Aim | 2 / 29 / 17 | 21.88% |
| Continuous | 5 / 5 / 38 | 50.00% |

Holding aim caused most of the drop. A separate [control](http://127.0.0.1:8765/studies.html?study=stridecontrol) used nine delivery settings, 144 games per arm. Dual 5, Even and Continuous returned identical results, terminal health and durations throughout. No Stride variation ships in the playable policy.

From `rikhil/`, reproduce the two panels in a clean results directory.

```sh
S4_MAX_WORKERS=1 node season7/stride/recipe.js run first control
node season7/stride/recipe.js report first control
node --test --test-concurrency=1 test/stride.test.js
```
