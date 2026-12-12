// Step 1 of Series 04. How do the existing players lose? Training seeds only.
// node season4/diagnose.js [pairs=30] [seed=91001]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { withPool } from './pool.js'

const load = n => JSON.parse(readFileSync(new URL('../dashboard/' + n + '.json', import.meta.url)))
const relay = load('relay'), legacy = load('penta'), opening = load('candidate')
const pairs = Number(process.argv[2] ?? 30), first = Number(process.argv[3] ?? 91001)
const roster = { Relay: relay, Legacy: legacy, Opening: opening }
const fixtures = [['Relay', 'Legacy'], ['Relay', 'Relay'], ['Opening', 'Legacy'], ['Opening', 'Relay']]

const jobs = [], meta = []
for (const [a, b] of fixtures) for (let i = 0; i < pairs; i++) for (const seat of a === b ? [0] : [0, 1]) {
  const options = { seed: first + i, side: 7000, shapes: 100 }
  const policies = seat ? [roster[b], roster[a]] : [roster[a], roster[b]]
  jobs.push({ kind: 'play', options, policies, limit: 4500, stride: 5 })
  meta.push({ a, b, seed: options.seed, seat })
}
let games
const usage = await withPool(async play => { games = await play(jobs) })
// Report every game from the first-named player's point of view.
games = games.map((g, i) => {
  const { seat } = meta[i]
  const flip = xs => seat ? [...xs].reverse() : xs
  const trace = g.trace.map(([t, ...r]) => [t, ...(seat ? [...r.slice(6), ...r.slice(0, 6)] : r)])
  return { ...meta[i], ticks: g.ticks, players: flip(g.players), farming: flip(g.farming), damage: flip(g.damage),
    contact: g.contact && { ...g.contact, first: seat ? 1 - g.contact.first : g.contact.first,
      level: flip(g.contact.level), health: flip(g.contact.health) }, trace }
})
mkdirSync(new URL('../runs/s4/', import.meta.url), { recursive: true })
writeFileSync(new URL('../runs/s4/diagnose.json', import.meta.url), JSON.stringify({ usage, games }))
console.log('games', games.length, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1),
  'ticks/s', Math.round(usage.ticks / usage.ms * 1000), 'workers', usage.workers)
