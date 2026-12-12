import { mkdirSync, writeFileSync, renameSync, readFileSync } from 'node:fs'
import { withPool } from './pool.js'
import { initial, space } from './player.js'
import { rng } from '../sim/engine.js'

const [dir = 'runs/penta', generations = '30', resume] = process.argv.slice(2)
const rounds = Number(generations)
if (!Number.isInteger(rounds) || rounds < 1) throw Error('Expected positive generation count')
mkdirSync(dir, { recursive: true })
const keys = Object.keys(space)
const mean = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length
const byKey = f => Object.fromEntries(keys.map(k => [k, f(k)]))
const state = resume ? JSON.parse(readFileSync(resume)) : {
  gen: 0, games: 0, ticks: 0, mu: initial, sd: byKey(k => space[k][1]), history: [initial]
}
const size = 16, pairs = 6, elites = 4
const start = Date.now(), prior = state.games
await withPool(async play => {
  for (let g = state.gen; g < rounds; g++) {
    const rand = rng(932651 + g)
    const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())
    const sample = () => byKey(k => Math.max(space[k][2], Math.min(space[k][3], state.mu[k] + state.sd[k] * normal())))
    const population = [state.mu, ...Array.from({ length: size - 1 }, sample)]
    // Shared seeds and opponent pool. Both seats are played on each seed.
    const opponents = Array.from({ length: pairs }, (_, i) => {
      if (i < 2) return state.mu
      if (i < 4) return state.history[Math.floor(rand() * state.history.length)]
      return sample()
    })
    const jobs = population.flatMap(p => opponents.flatMap((q, i) => {
      const seed = 10000 + g * pairs + i
      return [[p, q, seed, i % 2 === 1], [q, p, seed, i % 2 === 1]]
    }))
    const results = await play(jobs)
    const ranked = population.map((policy, i) => {
      const games = results.slice(i * pairs * 2, (i + 1) * pairs * 2)
      return { policy, score: mean(games.map((r, j) => j % 2 ? -r.reward : r.reward)) }
    }).sort((a, b) => b.score - a.score)
    const top = ranked.slice(0, elites)
    const center = byKey(k => mean(top.map(r => r.policy[k])))
    state.mu = byKey(k => .25 * state.mu[k] + .75 * center[k])
    state.sd = byKey(k => Math.max(space[k][1] * .15,
      .6 * state.sd[k] + .4 * Math.sqrt(mean(top.map(r => (r.policy[k] - center[k]) ** 2)))))
    state.history.push(state.mu)
    state.gen++
    state.games += results.length
    state.ticks += results.reduce((n, r) => n + r.ticks, 0)
    writeFileSync(dir + '/next.json', JSON.stringify(state))
    renameSync(dir + '/next.json', dir + '/checkpoint.json')
    console.log(state.gen, state.games, 'top score', ranked[0].score.toFixed(2),
      'games/s', Math.round((state.games - prior) * 1000 / (Date.now() - start)))
  }
})
