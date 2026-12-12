// Quick paired check between two saved players. Both seats on every seed.
// node season4/trial.js <fileA> <fileB> [pairs=10] [seed=91101] [small|full] [lag]
import { readFileSync } from 'node:fs'
import { withPool } from './pool.js'

const [fileA, fileB, pairs = '10', first = '91101', size = 'small', lag] = process.argv.slice(2)
const load = file => JSON.parse(readFileSync(file))
const a = load(fileA), b = load(fileB), full = size === 'full'
const jobs = []
for (let i = 0; i < Number(pairs); i++) for (const seat of [0, 1]) {
  const options = { seed: Number(first) + i, side: full ? 22300 : 7000, shapes: full ? 1000 : 100 }
  if (lag) Object.assign(options, { inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
  jobs.push({ kind: 'play', options, policies: seat ? [b, a] : [a, b], limit: full ? 24000 : 4500 })
}
let games
const usage = await withPool(async play => { games = await play(jobs) })
const rows = games.map((g, i) => {
  const flip = xs => i % 2 ? [...xs].reverse() : xs
  const players = flip(g.players), farming = flip(g.farming), damage = flip(g.damage)
  return { seed: jobs[i].options.seed, seat: i % 2, ticks: g.ticks, result: Number(players[0].alive) - Number(players[1].alive),
    level: players.map(p => p.level), xp: farming.map(f => f.polygonXP), penta: players.map(p => !!p.milestones[14]),
    hurt: damage.map(d => Math.round(d.enemy)), cause: damage.map(d => d.cause) }
})
const count = v => rows.filter(r => r.result === v).length
const mean = fn => (rows.reduce((s, r) => s + fn(r), 0) / rows.length).toFixed(1)
for (const r of rows) console.log(r.seed, r.seat, String(r.ticks).padStart(5), r.result > 0 ? 'W' : r.result < 0 ? 'L' : 'D',
  'lv', r.level.join('/'), 'xp', r.xp.join('/'), 'hurt', r.hurt.join('/'), r.cause.filter(Boolean).join(''))
console.log('A W/L/D', count(1), count(-1), count(0), '· mean level', mean(r => r.level[0]), 'vs', mean(r => r.level[1]),
  '· mean shape XP', mean(r => r.xp[0]), 'vs', mean(r => r.xp[1]), '· Penta', rows.filter(r => r.penta[0]).length, rows.filter(r => r.penta[1]).length)
console.log('ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1), 'workers', usage.workers)
