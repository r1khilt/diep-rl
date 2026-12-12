// Solo farming search. How much XP can Vanguard collect in three minutes on the
// small map with nobody else there? A cross-entropy search over the farming
// numbers only, on training seeds from 5,000,000. Dying costs the run its score.
// With `full` it searches the large-map farming numbers instead, and the goal
// is the time to a completed Penta Shot upgrade on the 22,300 map.
// node season5/farm.js [generations=50] [full]
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from '../season4/pool.js'
import { rng } from '../sim/engine.js'

const here = name => new URL('../' + name, import.meta.url)
const relay = JSON.parse(readFileSync(here('dashboard/relay.json')))
const generations = Number(process.argv[2] ?? 50), full = process.argv[3] === 'full'
const c = full ? { population: 16, elite: 4, seeds: 3, limit: 24000 } : { population: 24, elite: 6, seeds: 6, limit: 4500 }
const group = full ? 'farmLarge' : 'farm', world = full ? { side: 22300, shapes: 1000 } : { side: 7000, shapes: 100 }
const space = [[group, 'roam', .1, 2, .15], [group, 'safety', .2, 3, .2], [group, 'chase', .1, 2, .2], [group, 'earlySpeed', 0, 7, 1],
  [group, 'avoidCenter', 0, 3, .2], [group, 'inward', -.5, 1.5, .2], [group, 'standoff', 20, 300, 25], [group, 'novelty', .2, 3.5, .3], [group, 'rich', .8, 6, .5],
  ['vanguard', 'tri', .5, 4, .3], ['vanguard', 'crashNear', 1, 12, 1.5], ['vanguard', 'crashFar', .3, 6, .5], ['vanguard', 'richGain', -2, 6, .6]]
const start = { ...relay.scout, ...(full ? {} : relay.compact.scout), tri: 1.55, crashNear: 7, crashFar: 2, richGain: 0 }
const build = vector => {
  const weights = { ...relay, vanguard: {}, [group]: {} }
  space.forEach(([part, key], i) => { weights[part][key] = vector[i] })
  return weights
}
const random = rng(4242)
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
let mean = space.map(([, key]) => start[key]), sigma = space.map(s => s[4])
const history = []
const usage = await withPool(async play => {
  const measure = async (vectors, first) => {
    const jobs = vectors.flatMap(vector => Array.from({ length: c.seeds }, (_, k) => ({ kind: 'solo', options: { seed: first + k, ...world }, weights: build(vector), limit: c.limit, untilPenta: full })))
    const runs = await play(jobs)
    return vectors.map((_, v) => runs.slice(v * c.seeds, (v + 1) * c.seeds))
  }
  // Small map: XP after three minutes. Full map: minus the ticks to Penta Shot,
  // with the full limit charged for a death or an unfinished run.
  const value = runs => runs.reduce((s, r) => s + (full ? -(r.penta ? r.ticks : c.limit + (r.alive ? 0 : 6000)) : r.alive ? r.score : 0), 0) / runs.length
  for (let g = 0; g < generations; g++) {
    const vectors = [mean, ...Array.from({ length: c.population - 1 }, () => space.map(([, , lo, hi], i) => Math.max(lo, Math.min(hi, mean[i] + sigma[i] * normal()))))]
    const fitness = (await measure(vectors, (full ? 6_000_000 : 5_000_000) + g * c.seeds)).map(value)
    const ranked = vectors.map((_, i) => i).sort((a, b) => fitness[b] - fitness[a]).slice(0, c.elite), old = mean
    mean = space.map((_, i) => .3 * old[i] + .7 * ranked.reduce((s, v) => s + vectors[v][i], 0) / c.elite)
    sigma = space.map(([, , , , first], i) => Math.max(.1 * first, Math.sqrt(.7 * sigma[i] ** 2 + .3 * ranked.reduce((s, v) => s + (vectors[v][i] - old[i]) ** 2, 0) / c.elite)))
    history.push({ generation: g + 1, mean: fitness[0], best: fitness[ranked[0]], average: fitness.reduce((a, b) => a + b, 0) / fitness.length })
    if ((g + 1) % (full ? 1 : 5) === 0) console.log(g + 1, full ? 'minus ticks to Penta · mean' : 'XP at 3:00 · mean', Math.round(fitness[0]), 'best', Math.round(fitness[ranked[0]]), 'population', Math.round(history.at(-1).average))
    writeFileSync(here('runs/s5/farm' + (full ? '-full' : '') + '-mean.json'), JSON.stringify({ generation: g + 1, weights: build(mean), mean, history }))
  }
  // The same 24 held-back training seeds for the start and the result.
  c.seeds = full ? 12 : 24
  const [before, after] = await measure([space.map(([, key]) => start[key]), mean], full ? 6_900_000 : 5_900_000)
  const median = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
  const summary = runs => ({ score: Math.round(value(runs)), level: runs.reduce((s, r) => s + r.level, 0) / runs.length, died: runs.filter(r => !r.alive).length,
    penta: runs.filter(r => r.penta).length, runs: runs.length, medianPenta: median(runs.map(r => r.penta ? r.ticks : c.limit)),
    level15: Math.round(runs.reduce((s, r) => s + (r.reached[15] ?? c.limit), 0) / runs.length) })
  const report = { config: c, generations, usage: null, space: space.map(([group, key]) => group + '.' + key), start: space.map(([, key]) => start[key]), mean, history,
    held: { before: summary(before), after: summary(after) } }
  console.log('held-back seeds · before', JSON.stringify(report.held.before), '· after', JSON.stringify(report.held.after))
  writeFileSync(here('runs/s5/farm' + (full ? '-full' : '') + '.json'), JSON.stringify(report))
})
const report = JSON.parse(readFileSync(here('runs/s5/farm' + (full ? '-full' : '') + '.json')))
report.usage = usage
report.weights = build(report.mean)
writeFileSync(here('dashboard/farm' + (full ? '-full' : '') + '.json'), JSON.stringify(report))
console.log('games', usage.jobs, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1))
