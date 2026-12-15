# Offline training on Dedalus Machines

All commands run from `rikhil/`. Use Node 26.5.0, Python 3.10 or later on a POSIX machine and the simulator dependencies in [setup](../../README.md#setup). These tools are optional. The simulator and deployment use no cloud credentials.

## Try a 48-game PPO batch

```sh
node season7/cloud/example.js one
python3 -B season7/cloud/launch.py example-one-plan.json --check
python3 -B season7/cloud/test_budget.py
node --test test/cloud.test.js
```

These commands are offline. The example shortens the published Pioneer recipe to three updates, 16 games each, and a 300-tick horizon. To test the actual packaged code locally, switch to the disposable package and run

```sh
(cd runs/s7/cloud-example-one && S4_MAX_WORKERS=2 node season7/train.js local runs/s7/example-one-in.json)
```

Generate a **fresh package** with another name such as `two` before any upload. Keep only the packaged inputs in it. Local trials create extra files in that directory. The following commands allocate one billable machine and then read the local cost log.

```sh
node season7/cloud/example.js two
python3 -B season7/cloud/launch.py example-two-plan.json --check
python3 -B season7/cloud/launch.py example-two-plan.json
python3 -B season7/cloud/status.py --local
```

The launcher prompts with terminal echo disabled. Do not paste a key into code, shell commands or recipes. A successful run saves `runs/s7/example-two.json` locally. Its final weights are in the last archive entry. The example caps the batch estimate at $0.10 and the project estimate at $1. Previous local spending counts, so use a fresh project or an explicitly budgeted plan for larger runs.

## Larger experiments

[Current](../current/README.md) provides six full training recipes. For one 14-vCPU job, generate the input as in that study, then run

```sh
node season7/cloud/pack.js cloud-current current/train runs/s7/current-balanced-in.json
```

For an offline preview save this JSON under `runs/s7/current-plan.json` and run `python3 -B season7/cloud/launch.py current-plan.json --check`.

```json
{
  "pack": "cloud-current",
  "cpu": 14,
  "gib": 8,
  "timeout": 4400,
  "queue_seconds": 3600,
  "parallel": 1,
  "max_usd": 1.25,
  "project_max_usd": 5,
  "jobs": [
    {"entry":"current/train","name":"current-balanced","args":"runs/s7/current-balanced-in.json"}
  ]
}
```

The launch command prepends the output name. Each entry must be on the trainer list in [launch.py](launch.py). The packager follows JavaScript imports, includes the offline simulator compiled locally and supplies a fixed set of baseline policies. Files read dynamically by a trainer must also be listed explicitly. Use only trusted project recipes. Inspect the new package before launch. The packager rejects links and recognizable credential formats, and the launcher checks paths and scans the archive again. Scanning cannot prove that a file is safe to upload.

A recurrent job uses entry `memory/train` with arguments such as `both --config season7/recipes/memory.json`. This invokes [torch.sh](torch.sh) on the worker. A 14-core Linux x64 probe using PyTorch 2.8.0+cpu finished 24 batches of 64 games with 615,840 ticks and 38,784 decisions. The largest sampled log-probability discrepancy between PyTorch and the JavaScript actor was below 0.000001. This measured compatibility on one worker.

## Cost and cleanup

- The estimate in [budget.py](budget.py) uses $0.04536 per vCPU-hour, $0.01458 per GiB-hour, and $0.001 per machine-hour. Confirm provider pricing before relying on it. The planner adds ten minutes per job beyond the timeout. Retries, delays, account-wide usage and provider rounding can differ from this estimate. The provider invoice is authoritative.
- A local reservation holds the projected total and names across simultaneous launches in the same working directory. Completed expenses and running machines also count conservatively. The code rejects projected batches over $250 and project limits over $5,000. These numbers are safety limits for this experiment. The launcher cannot enforce a billing cap on the account. Use your own smaller plan limits.
- The launcher backs off when the account is full. Queue time is measured from the beginning of the plan. Jobs still waiting at expiry remain unstarted. Each allocated VM uses a two-minute autosleep setting and explicit deletion in the worker's cleanup path. The client checks the destroyed status or an HTTP 404 or 410.
- Use `python3 -B season7/cloud/status.py --interactive` for fresh progress checks. Only VMs recorded by this project are queried. A local `runs/s7/STOP` file prevents new allocations. Running trainers finish before their results are retrieved. Keep the launching process alive through deletion.
- After an interruption, inspect the ignored `costs.jsonl` and `reservations/` in `runs/s7/`. Confirm the recorded machines have been removed before clearing any stale reservation. A zero open count covers only recorded allocations. A lost network response can require checking the provider's console. Never delete unrelated machines.

Machine identifiers, raw job logs, disposable packages, reservations and unselected model files stay under the ignored `runs/` directory.

## Separate training packages

Use `S7_STANDALONE=1` with the packager to omit the unrelated local
arena controllers Jetty and Riptide. This applies the same isolated
dispatcher to dependency discovery and to the packaged code. It retains
the order of the original wrappers. The packager rejects separate study
directories in the resulting dependency list. Use only explicit training
inputs. Inspect the resulting package before uploading it.

A Venture training job gets an early stop budget 280 seconds below the
execution timeout, with a minimum of ten seconds. Use the [checkpoint
instructions](../venture/README.md) to resume an unfinished run and count
the recovered prefix only once.

## Recover an interrupted launch

First confirm that the old launcher has stopped and identify its open tags
in the local ledger. List the exact names to inspect. The first command
only validates those entries. The second one contacts the provider.

```sh
python3 -B season7/cloud/recover.py example-two
python3 -B season7/cloud/recover.py --apply example-two
```

Recovery never allocates a worker or starts another training job. It checks
the machine ID, CPU, memory and matching trainer command across execution
pages. It waits for a running trainer. Retrieving a finished job can wake
a sleeping worker. A local cache in `runs/s7/transfers` retains chunks by
SHA-256 so that a retry can reuse them. The worker is removed only after a
verified local save. Conflicting snapshots get separate names. A missing
command, missing checkpoint or unconfirmed deletion requires investigation.
A completed transfer still needs the trainer's own completeness checks
before a result can enter a comparison.

The launcher can accept several plans in one invocation with a single
hidden prompt. Test them together with a trailing `--check`. It checks all
packages before allocation, rejects repeated names, applies the combined
cost ceiling, and schedules at most ten workers across all plans, subject to the lower resource limits below. Transfers
share four simultaneous API requests per process. Separate launcher
processes still share the local reservation ledger.


## Shared account limits and recovery

This checkout caps its own machines across concurrent launches. One file lock
covers the local ledger check, create request and recorded allocation. Sleeping
workers count until deletion is confirmed. A four-GiB disk is included for
each older record that predates disk logging.

| Resource | Project maximum |
| --- | ---: |
| Machines | 10 |
| vCPUs | 133 |
| RAM | 76 GiB |
| Storage | 38 GiB |

The slot ceiling uses half the observed 20 slots. The other values round
down half of an observed allocation of 267 vCPUs, 152 GiB RAM and 76 GiB
storage. These are conservative local limits. Provider quotas can change
and separate clones do not share the lock. With 14 vCPUs, eight GiB of
memory and four GiB of storage per machine, at most nine run concurrently.
No other project's machine is eligible for cleanup.

A lost create reply leaves `runs/s7/pending-machine.json` with the intended
resources and idempotency key. New allocations stop until the operator
reconciles that request against provider records. Never assume that a server
error means no allocation occurred. Keep the ledger, pending request and
transfer cache private.

For a lost response, verify the original name, resources and package against the
pending record. Keep the original package unchanged. Make a temporary copy of
that plan in `runs/s7` with just the pending job in its `jobs` list. When the
service is reachable and the original creator has exited, run from `rikhil/`.

```sh
python3 -B season7/cloud/launch.py --retry-pending retry-one.json --check
python3 -B season7/cloud/launch.py --retry-pending retry-one.json
```

The first command checks the plan and package offline. The second reserves
the cost again, checks the original size, tag and package name under the
fleet lock, reads the machine inventory and resends the stored creation
request with its original idempotency key. This can create a paid worker if
the first request never arrived. A matching size alone cannot assign an
instance to this project. Only the ID returned for that key can be used.
Elapsed cost is estimated from the original attempt. Another failure leaves
the pending record in place. Do not clear it to get around a provider outage.

New trainers use `/var/tmp/work` to keep their checkpoints across automatic
sleep. Recovery recognizes the original `/tmp/work` as well. After a poll
or transfer failure, the launcher finds the matching training execution
and waits for a terminal state. Once training has started, the machine is
released only after a verified local save. If recovery fails, inspect
`costs.jsonl` and use the explicit recovery command above. Interrupted
snapshots may contain fewer games than requested and require the experiment's
own validation before comparison. A cached chunk is reused only under its
expected digest and the final transfer is checked end to end.

### Unconfirmed deletion during setup

When setup ends before training and the subsequent deletion cannot be
confirmed, the launcher records a failed cleanup. A regular recovery
attempt cannot find a training command. For an entry from the current
launcher, wait for its cleanup routine to return. Validate that exact
job's local receipt with `python3 -B season7/cloud/unstarted.py example-two`.

With `--apply`, this command checks the machine identity, resources and
all recorded execution pages. It only retries deletion if the history is
empty or consists entirely of completed commands from the install step.
It refuses unknown commands, running jobs and any evidence of training.
If the provider already removed the machine, it records the confirmation.
Otherwise the estimated billing interval stays open until deletion is
confirmed. The command never launches a machine or restarts training.
