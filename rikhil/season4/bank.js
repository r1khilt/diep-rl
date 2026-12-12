// Replay-prefix bank. Training seeds only. Each entry is a moment in one of
// Relay's games: just before it first sees the rival, a second before it first
// takes fire, or after 90 ticks without XP once contact has begun. From that
// identical past, the same seat is handed to another controller that has been
// watching its own frames all along. The opponent stays live and responsive.
// Conditional starts are biased examples, so nothing here decides promotion.
// node season4/bank.js [seeds=30]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { withPool } from './pool.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const relay = load('dashboard/relay.json'), legacy = load('dashboard/penta.json')
const arms = { Sentry: load('models/sentry.json') }
if (existsSync(here('models/commander.json'))) arms.Commander = load('models/commander.json')
const seeds = Number(process.argv[2] ?? 30), limit = 4500
const base = []
for (let i = 0; i < seeds; i++) {
  const options = { seed: 91001 + i, side: 7000, shapes: 100 }
  base.push({ options, opponent: 'Legacy', seat: 0, policies: [relay, legacy] })
  base.push({ options, opponent: 'Legacy', seat: 1, policies: [legacy, relay] })
  base.push({ options, opponent: 'Relay', seat: 0, policies: [relay, relay] })
}
const side = (row, seat) => row.slice(1 + 6 * seat, 7 + 6 * seat)
const outcome = (game, seat) => {
  const me = game.players[seat], other = game.players[1 - seat]
  return { result: Number(me.alive) - Number(other.alive), ticks: game.ticks, level: [me.level, other.level],
    xp: [game.farming[seat].polygonXP, game.farming[1 - seat].polygonXP] }
}
const entries = []
const usage = await withPool(async play => {
  const originals = await play(base.map(b => ({ kind: 'play', options: b.options, policies: b.policies, limit, stride: 5 })))
  originals.forEach((game, i) => {
    const { seat } = base[i], seen = game.players[seat].seen
    if (seen === null) return
    const pivots = { contact: Math.max(1, seen - 1) }
    const hit = game.damage[seat].firstEnemy
    if (hit && hit - 25 > pivots.contact) pivots.fire = hit - 25
    // First stretch of 90 ticks without score after contact.
    const rows = game.trace.filter(r => r[0] >= seen)
    const dry = rows.find((r, k) => k >= 18 && side(r, seat)[4] === side(rows[k - 18], seat)[4])
    if (dry && dry[0] < game.ticks - 50) pivots.dry = dry[0]
    for (const [reason, pivot] of Object.entries(pivots)) {
      const at = game.trace.findLast(r => r[0] <= pivot)
      entries.push({ id: entries.length, seed: base[i].options.seed, opponent: base[i].opponent, seat, reason, pivot,
        state: { level: [side(at, seat)[3], side(at, 1 - seat)[3]], health: [side(at, seat)[2], side(at, 1 - seat)[2]] },
        original: outcome(game, seat), base: i })
    }
  })
  // The untouched continuation must reproduce the recorded game from the fork.
  const checks = await play(entries.map(e => ({ kind: 'play', options: base[e.base].options, policies: base[e.base].policies, limit, pivot: e.pivot, stride: 20 })))
  checks.forEach((game, k) => {
    const e = entries[k]
    assert.deepEqual(outcome(game, e.seat), e.original)
    e.digest = game.digest
    e.arms = { Relay: { ...e.original, trace: game.trace } }
  })
  for (const [name, weights] of Object.entries(arms)) {
    const games = await play(entries.map(e => {
      const shadow = [null, null]
      shadow[e.seat] = weights
      return { kind: 'play', options: base[e.base].options, policies: base[e.base].policies, limit, pivot: e.pivot, shadow, checkDigest: e.digest, stride: 20 }
    }))
    games.forEach((game, k) => { entries[k].arms[name] = { ...outcome(game, entries[k].seat), trace: game.trace } })
  }
})
const names = ['Relay', ...Object.keys(arms)]
const summary = []
for (const reason of ['contact', 'fire', 'dry']) for (const opponent of ['Legacy', 'Relay', 'all']) {
  const group = entries.filter(e => e.reason === reason && (opponent === 'all' || e.opponent === opponent))
  const row = { reason, opponent, prefixes: group.length, arms: {} }
  for (const name of names) {
    const rs = group.map(e => e.arms[name])
    row.arms[name] = { win: rs.filter(r => r.result > 0).length, loss: rs.filter(r => r.result < 0).length,
      draw: rs.filter(r => r.result === 0).length, margin: rs.reduce((s, r) => s + r.xp[0] - r.xp[1], 0) / Math.max(1, rs.length) }
  }
  summary.push(row)
  if (opponent === 'all') console.log(reason.padEnd(8), 'prefixes', String(group.length).padStart(3), names.map(n =>
    n + ' ' + row.arms[n].win + '-' + row.arms[n].loss + '-' + row.arms[n].draw).join(' · '))
}
// Keep replay paths for the forks where the controllers disagreed on outcome.
const diverse = entries.filter(e => new Set(names.map(n => e.arms[n].result)).size > 1)
const keep = new Set([...diverse.filter(e => e.reason === 'contact').slice(0, 8), ...diverse.filter(e => e.reason === 'fire').slice(0, 5),
  ...diverse.filter(e => e.reason === 'dry').slice(0, 5)].map(e => e.id))
for (const e of entries) {
  delete e.base
  for (const arm of Object.values(e.arms)) if (keep.has(e.id)) arm.trace = arm.trace.filter(r => r[0] >= e.pivot - 200)
    else delete arm.trace
}
writeFileSync(here('dashboard/bank.json'), JSON.stringify({ seeds, limit, names, usage, summary, entries }))
console.log('prefixes', entries.length, 'reproduced', entries.length, 'games', usage.jobs, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1), 'workers', usage.workers)
