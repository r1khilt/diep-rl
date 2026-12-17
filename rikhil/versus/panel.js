// Danny's best (PPO Booster, fix3 update 2650) against Rikhil's best (Tempo,
// level-45 Penta Shot) on fresh starts, from both seats, in two formats:
//   standard  Rikhil's duel: 3,000 arena, no shapes, 60 seconds
//   danny     Danny's duel training: 5,000–8,000 arena, 50–130 shapes, 90 seconds
// Stock physics and no latency for both. Results are from Danny's side.
//   node versus/panel.js [starts=64]      writes dashboard/versus.json
import { withPool } from '../season4/pool.js'
import { read, save } from '../season6/common.js'
import { rng } from '../sim/engine.js'

const starts = Number(process.argv[2] || 64)
const danny = { booster: 'models/danny-fix3-2650' }, tempo = read('models/tempo.json')
const formats = { standard: { first: 17000000, limit: 60 * 25 }, danny: { first: 17100000, limit: 90 * 25 } }
const jobs = Object.entries(formats).flatMap(([condition, { first, limit }]) =>
  Array.from({ length: starts }, (_, i) => [0, 1].map(seat =>
    ({ kind: 'endgame', policies: [danny, tempo], seed: first + i, seat, condition, limit }))).flat())

// 95% interval for Danny's mean (win − loss) per game, resampling starts with both seats kept together.
function interval(rows) {
  const by = Object.values(Object.groupBy(rows, r => r.seed)).map(g => g.reduce((s, r) => s + r.result, 0))
  const r = rng(17), means = []
  for (let k = 0; k < 4000; k++) {
    let s = 0
    for (let i = 0; i < by.length; i++) s += by[Math.floor(r() * by.length)]
    means.push(s / (2 * by.length))
  }
  means.sort((a, b) => a - b)
  return [means[100], means[3899]].map(v => Math.round(v * 1000) / 1000)
}
const summary = rows => ({
  games: rows.length, dannyWins: rows.filter(r => r.result > 0).length, tempoWins: rows.filter(r => r.result < 0).length,
  draws: rows.filter(r => !r.result).length,
  meanSeconds: Math.round(rows.reduce((s, r) => s + r.ticks, 0) / rows.length / 25 * 10) / 10,
  dannyDamageDealt: Math.round(rows.reduce((s, r) => s + r.hurt[1], 0) / rows.length),
  tempoDamageDealt: Math.round(rows.reduce((s, r) => s + r.hurt[0], 0) / rows.length),
  netPerGame95: interval(rows)
})

const start = Date.now()
const usage = await withPool(async play => {
  const rows = (await play(jobs)).map((g, i) => ({ condition: jobs[i].condition, seed: g.seed, seat: g.seat, result: g.result,
    ticks: g.ticks, timeout: g.timeout, hp: g.hp.map(Math.round), hurt: g.hurt.map(Math.round) }))
  const byFormat = Object.fromEntries(Object.keys(formats).map(c => [c, summary(rows.filter(r => r.condition === c))]))
  save('dashboard/versus.json', { updated: Date.now(), elapsedSeconds: Math.round((Date.now() - start) / 1000),
    danny: 'models/danny-fix3-2650 (danny/booster/models/fix3_2650.pt)', rikhil: 'models/tempo.json',
    seeds: Object.fromEntries(Object.entries(formats).map(([c, f]) => [c, [f.first, f.first + starts - 1]])),
    overall: summary(rows), byFormat, rows })
  console.table({ ...byFormat, overall: summary(rows) })
}, Number(process.env.S4_WORKERS) || 4)
console.log(usage.jobs, 'games ·', usage.ticks, 'ticks ·', usage.workers, 'workers ·', Math.round(usage.ms / 1000), 's')
