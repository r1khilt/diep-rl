// Bounded worker pool for Series 04 jobs. Five simulation workers is the
// ceiling for the whole project. Workers exit as soon as the batch finishes.
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { once } from 'node:events'

if (!isMainThread) {
  const { handle } = await import('./jobs.js')
  parentPort.on('message', job => parentPort.postMessage(handle(job)))
}

// Five is the standing ceiling. S4_MAX_WORKERS raises it only for a run the
// owner has explicitly allowed to use the whole machine.
export const workerLimit = Number(process.env.S4_MAX_WORKERS) || 5

export async function withPool(run, requested = workerLimit) {
  // S4_WORKERS lowers the count so a long run and a short check share the ceiling.
  const count = Math.max(1, Math.min(workerLimit, requested, Number(process.env.S4_WORKERS) || workerLimit, availableParallelism() - (process.env.S4_DEDICATED === '1' ? 0 : 2)))
  const workers = Array.from({ length: count }, () => new Worker(new URL(import.meta.url)))
  const usage = { workers: count, jobs: 0, ticks: 0, ms: 0 }
  async function play(jobs) {
    const out = [], started = performance.now()
    let index = 0
    await Promise.all(workers.map(async worker => {
      while (index < jobs.length) {
        const at = index++
        worker.postMessage(jobs[at])
        ;[out[at]] = await once(worker, 'message')
      }
    }))
    usage.jobs += jobs.length
    usage.ticks += out.reduce((s, r) => s + (r.simulated ?? r.ticks ?? 0), 0)
    usage.ms += performance.now() - started
    return out
  }
  try { await run(play, usage) }
  finally { await Promise.all(workers.map(w => w.terminate())) }
  return usage
}
