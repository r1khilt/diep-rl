// Frozen evaluation for Series 04. No tuning happens in this file.
// Seed ranges are disjoint from each other and from all training:
//   92001+ selection · 93001+ final comparison · 94001+ independent verification
// node season4/evaluate.js selection|final|verify
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from './pool.js'
import { conditions, record, tally, bySeed, interval, paired } from './panel.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const stage = process.argv[2]
const relay = load('dashboard/relay.json')
const roster = { Relay: relay, Legacy: load('dashboard/penta.json'), Opening: load('dashboard/candidate.json') }
const compact = (scout, combat) => ({ ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, ...scout }, combat: { ...relay.compact.combat, ...combat } } })
// Opponents no candidate trained against. Rusher closes in on sight and
// brawls at short range. Farmer never starts a fight while it has shapes.
const unseen = { Rusher: compact({ engage: 2000 }, { range: 200, pressure: 2 }), Farmer: compact({ engage: 0 }, {}) }
const kinds = ['standard', 'lag', 'physics']
const plan = []
const add = (panel, player, opponent, map, first, seeds, condition = i => 'standard') => {
  for (let i = 0; i < seeds; i++) for (const seat of [0, 1])
    plan.push({ stage, panel, player, opponent, map, seed: first + i, seat, condition: condition(i) })
}

if (stage === 'selection') {
  // Which frozen challenger goes forward? Every candidate meets the same games.
  Object.assign(roster, { Sentry: load('models/sentry.json') })
  for (const file of process.argv.slice(3)) roster[file.split('/').pop().replace('.json', '')] = load(file)
  const candidates = Object.keys(roster).filter(name => !['Relay', 'Legacy', 'Opening'].includes(name))
  for (const player of candidates) for (const opponent of ['Relay', 'Legacy', 'Sentry'])
    add('selection', player, opponent, 'small', 92001, 16, i => i % 2 ? 'lag' : 'standard')
} else {
  Object.assign(roster, load('models/challenger4.json').roster, unseen)
  const challenger = load('models/challenger4.json').name
  if (stage === 'final') {
    // Challenger and incumbent face the same opponents on the same seeds.
    for (const player of [challenger, 'Relay']) {
      for (const opponent of ['Legacy', 'Relay', 'Opening']) add('small', player, opponent, 'small', 93001, 36, i => kinds[i % 3])
      for (const opponent of ['Legacy', 'Relay']) add('full', player, opponent, 'full', 93101, 10)
    }
  } else if (stage === 'verify') {
    add('head-to-head', challenger, 'Relay', 'small', 94001, 36, i => kinds[i % 3])
    add('head-to-head full', challenger, 'Relay', 'full', 94101, 10)
    for (const opponent of ['Rusher', 'Farmer']) {
      add('unseen', challenger, opponent, 'small', 94201, 12)
      add('unseen', 'Relay', opponent, 'small', 94201, 12)
    }
    for (const name of Object.keys(load('models/challenger4.json').roster))
      if (name !== challenger) add('siblings', challenger, name, 'small', 94301, 12)
  } else throw Error('Expected selection, final or verify')
}

const jobs = plan.map(({ player, opponent, map, seed, seat, condition }) => {
  const { options, limit } = conditions(seed, map, condition)
  return { kind: 'play', options, limit, policies: seat ? [roster[opponent], roster[player]] : [roster[player], roster[opponent]] }
})
let games
const usage = await withPool(async play => { games = await play(jobs) })
const records = games.map((game, i) => ({ ...plan[i], ...record(game, plan[i].seat, jobs[i].limit) }))

const groups = new Map()
for (const r of records) {
  const key = [r.panel, r.player, r.opponent].join(' · ')
  ;(groups.get(key) ?? groups.set(key, []).get(key)).push(r)
}
const summary = [...groups].map(([key, rs]) => ({ key, panel: rs[0].panel, player: rs[0].player, opponent: rs[0].opponent,
  ...tally(rs), score: interval([...bySeed(rs).values()]) }))
for (const s of summary) console.log(s.key.padEnd(44), 'W/L/D', s.win, s.loss, s.draw, '· score', s.score.mean.toFixed(2),
  '[' + s.score.low.toFixed(2) + ', ' + s.score.high.toFixed(2) + ']', '· first 1k', s.first1000 + '/' + s.games, '· Penta', s.penta)
const report = { stage, usage, records, summary }
if (stage === 'selection') {
  report.ranking = Object.keys(roster).filter(name => !['Relay', 'Legacy', 'Opening'].includes(name)).map(player => {
    const mine = records.filter(r => r.player === player)
    const versus = ['Relay', 'Legacy', 'Sentry'].map(o => interval([...bySeed(mine.filter(r => r.opponent === o)).values()]).mean)
    // Half the overall score, half the weakest matchup, as in Series 03.
    return { player, ...tally(mine), score: .5 * interval([...bySeed(mine).values()]).mean + .5 * Math.min(...versus), versus }
  }).sort((a, b) => b.score - a.score)
  for (const r of report.ranking) console.log(r.player.padEnd(16), 'score', r.score.toFixed(3), 'W/L/D', r.win, r.loss, r.draw, 'vs', r.versus.map(v => v.toFixed(2)).join(' '))
} else if (stage === 'final') {
  const challenger = load('models/challenger4.json').name
  report.challenger = challenger
  report.paired = ['small', 'full'].map(panel => {
    const of = player => records.filter(r => r.panel === panel && r.player === player)
    return { panel, result: paired(of(challenger), of('Relay')), margin: paired(of(challenger), of('Relay'), r => r.xp[0] - r.xp[1]),
      conditions: panel === 'small' ? kinds.map(k => ({ condition: k,
        result: paired(of(challenger).filter(r => r.condition === k), of('Relay').filter(r => r.condition === k)) })) : [] }
  })
  for (const p of report.paired) console.log('paired', p.panel, 'result difference', p.result.mean.toFixed(2),
    '[' + p.result.low.toFixed(2) + ', ' + p.result.high.toFixed(2) + ']', 'on', p.result.seeds, 'seeds')
  // Promotion needs a clear paired gain on both maps, with no map going backwards.
  report.promote = report.paired.every(p => p.result.low > 0)
  console.log('promote', report.promote)
}
writeFileSync(here('dashboard/series4-' + stage + '.json'), JSON.stringify(report))
console.log('games', records.length, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1), 'workers', usage.workers)
