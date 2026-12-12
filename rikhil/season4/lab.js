// Duel lab. Two players start at chosen levels in a small arena without
// shapes and spend their points legally. Measures who wins a fair fight.
// node season4/lab.js <fileA> <fileB> [pairs=8] [seed=91201] [out] [levels] [gaps]
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from './pool.js'

const [fileA, fileB, pairs = '8', first = '91201', out, levelArg, gapArg] = process.argv.slice(2)
const load = file => JSON.parse(readFileSync(file))
const a = load(fileA), b = load(fileB)
const levels = levelArg ? levelArg.split(',').map(Number) : [1, 3, 5, 8, 12, 16, 20, 25, 30, 37, 45]
const gaps = gapArg ? gapArg.split(',').map(Number) : [0, 1, 2, 3]
const jobs = [], meta = []
levels.forEach((mine, i) => {
  for (const gap of gaps) {
    for (const j of gap ? [i - gap, i + gap] : [i]) {
      const theirs = levels[j]
      if (theirs === undefined) continue
      for (let k = 0; k < Number(pairs); k++) for (const seat of [0, 1]) {
        const options = { seed: Number(first) + k, side: 3000, shapes: 0,
          startLevels: seat ? [theirs, mine] : [mine, theirs] }
        jobs.push({ kind: 'play', options, policies: seat ? [b, a] : [a, b], limit: 1500 })
        meta.push({ mine, theirs, seat, seed: options.seed })
      }
    }
  }
})
let games
const usage = await withPool(async play => { games = await play(jobs) })
const rows = games.map((g, i) => {
  const { seat } = meta[i]
  const alive = seat ? [...g.players].reverse().map(p => p.alive) : g.players.map(p => p.alive)
  const hurt = seat ? [...g.damage].reverse().map(d => d.enemy) : g.damage.map(d => d.enemy)
  return { ...meta[i], ticks: g.ticks, result: Number(alive[0]) - Number(alive[1]), hurt }
})
const cells = new Map()
for (const r of rows) {
  const key = r.mine + ':' + r.theirs
  const c = cells.get(key) ?? cells.set(key, { mine: r.mine, theirs: r.theirs, n: 0, win: 0, loss: 0, ticks: 0, dealt: 0, taken: 0 }).get(key)
  c.n++; c.win += r.result > 0; c.loss += r.result < 0; c.ticks += r.ticks; c.dealt += r.hurt[1]; c.taken += r.hurt[0]
}
const table = [...cells.values()]
console.log('A level \\ B level · A wins-losses of n (draws are time limits)')
console.log('      ' + levels.map(l => String(l).padStart(8)).join(''))
for (const mine of levels) console.log(String(mine).padStart(6) + levels.map(theirs => {
  const c = cells.get(mine + ':' + theirs)
  return (c ? c.win + '-' + c.loss + '/' + c.n : '·').padStart(8)
}).join(''))
const even = table.filter(c => c.mine === c.theirs)
console.log('diagonal ' + even.map(c => c.mine + ':' + c.win + '-' + c.loss).join('  '))
const sum = (xs, fn) => xs.reduce((s, c) => s + fn(c), 0)
console.log('even levels · A', sum(even, c => c.win), 'B', sum(even, c => c.loss), 'of', sum(even, c => c.n),
  '· all cells · A', sum(table, c => c.win), 'B', sum(table, c => c.loss), 'of', sum(table, c => c.n))
console.log('games', rows.length, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1), 'workers', usage.workers)
if (out) writeFileSync(out, JSON.stringify({ levels, pairs: Number(pairs), first: Number(first), table, usage }))
