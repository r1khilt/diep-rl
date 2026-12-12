import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { once } from 'node:events'

if (!isMainThread) {
  const { duelWorker, progressionWorker } = await import('../sim/episode.js')
  const { match } = await import('./match.js')
  const make = duelWorker()
  const { rollout } = await import("./rollout.js")
  const progress = progressionWorker()
  parentPort.on('message', batch => {
    parentPort.postMessage(batch.map(args => args[0] === 'farm' ? rollout(progress, ...args.slice(1)) : match(make, ...args)))
  })
}

export async function withPool(run) {
  const count = Math.max(1, Math.min(5, availableParallelism() - 2))
  const workers = Array.from({ length: count }, () => new Worker(new URL(import.meta.url)))
  async function play(jobs) {
    const out = []
    let index = 0
    await Promise.all(workers.map(async worker => {
      while (index < jobs.length) {
        const start = index
        index += 1
        worker.postMessage(jobs.slice(start, index))
        const [results] = await once(worker, 'message')
        results.forEach((r, i) => { out[start + i] = r })
      }
    }))
    return out
  }
  try { await run(play) }
  finally { await Promise.all(workers.map(w => w.terminate())) }
}
