# Bulwark

A single decision on the first live camera frame chooses a pilot for the whole duel.
Use `createBulwark(policy, side, base)` from `index.js` with a fresh Aurora
agent as `base`. Dispatch Bulwark before Bastion because both keys are present.
`clear.json` retains Bastion if no visible neutral polygon appears and uses
Aurora otherwise. A clear opening can miss obstacles beyond the camera.
`local.json` is the separately frozen learned policy from [the protocol](protocol.md).
It retains Bastion only for four or more shapes in the sightline corridor.

## Reproduction

Run with Node 26 from `rikhil/`. Use the checked-in data for a quick audit.

```sh
node --test test/bulwark.test.js
node season7/bulwark/replay.js
```

To regenerate the panels with at most three workers, run the following in order.
Each file replaces the previous one only after the process succeeds.

```sh
set -e
b=season7/bulwark
generate() {
  target="$1"
  shift
  node "$@" > "$b/$target.tmp"
  mv "$b/$target.tmp" "$b/$target.json"
}
generate train "$b/pool.js"
generate selection "$b/fit.js"
generate guards "$b/guards.js"
generate local "$b/confirm.js" model
generate clear "$b/clear.js"
generate confirm "$b/confirm.js"
node --test test/bulwark.test.js
```

Each row follows the schedule from `plan(settings)` and contains the opening
features, Aurora game and Bastion game. Game fields are result, ticks, timeout
flag and each player's remaining HP in thousandths, candidate first. The gates
reuse these two games per assignment. Direct simulator replays check dispatch
on examples of each available branch for each layout, opponent and seat.
Counts exclude duplicate checks and inferred gate scores. Both pilots faced only
Quay and Pincer at half observation rate with two ticks of input delay.

## Results

The 96 development seeds cost 1,536 games and 320,560 ticks. The 128 fresh
seeds cost 2,048 games and 410,325 ticks. Combined cost was 3,584 unique
scheduled games and 730,885 ticks. Scores below are confirmation points
per game as percentages, counting draws as half.

| Arena | Aurora | Bastion | Learned | Guarded | Clear |
|---|---:|---:|---:|---:|---:|
| Shape-rich | 50.29 | 48.24 | 49.41 | 49.41 | 50.29 |
| Open | 59.28 | 64.36 | 59.28 | 64.36 | 64.36 |
| Equal mix | 54.79 | 56.30 | 54.35 | 56.88 | 57.32 |

The primary learned gate failed to establish a shape-rich gain against Bastion
(+1.17 percentage points, paired 95% interval −3.52 to +6.05) and lost 5.08
points in open arenas. Clear retained Bastion on all 512 open assignments and
chose Aurora on all 512 shape-rich assignments. Its equal-mix change was +1.03
points against Bastion (−1.46 to +3.52) and +2.54 against Aurora (+0.29 to
+4.74). Clear is exploratory, with no adjustment for multiple comparisons.
The panel does not establish superiority over Bastion.
