// Behaviour cloning. Rule-based Sentry plays the fixed opponents and a network
// learns to name the same skill from the same summary. This is only the
// starting point for self-play. Demonstration seeds start at 900,000.
// node season4/imitate.js [games=400]
import { writeFileSync, mkdirSync } from 'node:fs'
import { withPool } from './pool.js'
import { rng } from '../sim/engine.js'
import { layout, init, optimizer, imitate } from './net.js'
import { inputs, skills } from './commander.js'
import { here, fixed, skillset, net, world, commander } from './league.js'

const games = Number(process.argv[2] ?? 400), random = rng(1907)
const names = Object.keys(fixed)
const jobs = Array.from({ length: games }, (_, i) => {
  const { options, limit } = world(random)
  return { kind: 'demonstrate', options: { ...options, seed: 900_000 + i }, limit, teacher: skillset,
    opponent: fixed[names[i % names.length]], seat: (i >> 1) % 2 }
})
let demos
const usage = await withPool(async play => { demos = await play(jobs) })
const total = demos.reduce((s, d) => s + d.act.length, 0)
const obs = new Float32Array(total * inputs), labels = new Uint8Array(total)
let at = 0
for (const d of demos) { obs.set(d.obs, at * inputs); labels.set(d.act, at); at += d.act.length }
const share = skills.map((_, a) => (labels.reduce((s, v) => s + (v === a), 0) / total).toFixed(3))
const L = layout(inputs, net.hidden, skills.length), theta = init(L, rng(4041))
const fit = imitate(L, theta, optimizer(L), obs, labels, { epochs: 30, minibatch: 512, rate: 1e-3, maxNorm: 5, smoothing: .15 }, random)
mkdirSync(here('runs/s4/rl/'), { recursive: true })
writeFileSync(here('runs/s4/rl/clone.json'), JSON.stringify(commander([...theta])))
console.log('demonstrations', games, 'decisions', total, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1))
console.log('teacher skill shares', skills.map((s, i) => s + ' ' + share[i]).join(' · '))
console.log('cross-entropy', fit.loss.toFixed(3), 'agreement', (100 * fit.agreement).toFixed(1) + '%')
