// Frozen evaluation for Series 05. No tuning happens in this file. The seed
// ranges are new and disjoint from Series 04 and from all training:
//   95001+ selection · 96001+ final comparison · 97001+ independent verification
// The incumbent is Commander, the Series 04 pick. Relay is kept as a reference.
// A fourth stage was added after verification, on 99001+: see `confirm` below.
// A fifth, `confirm2` on 100001+, tests the retrained Captain the same way.
// node season5/evaluate.js selection <candidate files…> | final | verify | confirm | confirm2
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from '../season4/pool.js'
import { conditions, record, tally, bySeed, interval, paired } from '../season4/panel.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const stage = process.argv[2]
const relay = load('dashboard/relay.json')
const compact = (scout, combat) => ({ ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, ...scout }, combat: { ...relay.compact.combat, ...combat } } })
const roster = {
  Relay: relay, Legacy: load('dashboard/penta.json'), Opening: load('dashboard/candidate.json'),
  Sentry: load('models/sentry.json'), Commander: load('models/commander.json'),
  Rusher: compact({ engage: 2000 }, { range: 200, pressure: 2 })
}
// Opponents nothing in Series 05 trained against. Charger closes to point-blank
// and chases. Sniper holds long range with more lead. Hunter is Sentry with no
// patience: it attacks at any edge.
const unseen = {
  Charger: compact({ engage: 2000 }, { range: 120, pressure: 2.5, pursuit: 1 }),
  Sniper: compact({ engage: 1100 }, { range: 660, lead: 1.3, orbit: .6 }),
  Hunter: { ...relay, sentry: { ...load('models/sentry.json').sentry, press: -.4, hold: -.8, latePress: -.4, pressHealth: .3 } }
}
const league = ['Relay', 'Legacy', 'Opening', 'Sentry', 'Rusher'], incumbent = 'Commander'
const kinds = ['standard', 'lag', 'physics']
const plan = []
const add = (panel, player, opponent, map, first, seeds, condition = i => 'standard') => {
  for (let i = 0; i < seeds; i++) for (const seat of [0, 1])
    plan.push({ stage, panel, player, opponent, map, seed: first + i, seat, condition: condition(i) })
}
let candidates = [], challenger, learner
if (stage === 'selection') {
  for (const file of process.argv.slice(3)) roster[file.split('/').pop().replace('.json', '')] = load(file)
  candidates = Object.keys(roster).filter(name => !(name in unseen) && !league.includes(name) && name !== incumbent)
  for (const player of candidates) for (const opponent of ['Relay', 'Sentry', 'Rusher', incumbent])
    add('selection', player, opponent, 'small', 95001, 16, i => i % 2 ? 'lag' : 'standard')
} else {
  const chosen = load('models/challenger5.json')
  Object.assign(roster, chosen.roster, unseen)
  challenger = chosen.name
  if (stage === 'final') {
    // Challenger and incumbent face the same opponents on the same seeds, then each other.
    for (const player of [challenger, incumbent]) {
      for (const opponent of league) add('small', player, opponent, 'small', 96001, 36, i => kinds[i % 3])
      for (const opponent of ['Relay', 'Sentry']) add('full', player, opponent, 'full', 96101, 10)
    }
    add('small direct', challenger, incumbent, 'small', 96001, 36, i => kinds[i % 3])
    add('full direct', challenger, incumbent, 'full', 96101, 10)
  } else if (stage === 'verify') {
    add('direct', challenger, incumbent, 'small', 97001, 36, i => kinds[i % 3])
    add('direct full', challenger, incumbent, 'full', 97101, 10)
    add('reference', challenger, 'Relay', 'small', 97201, 12)
    for (const opponent of Object.keys(unseen)) for (const player of [challenger, incumbent]) add('unseen', player, opponent, 'small', 97301, 12)
    for (const name of Object.keys(chosen.roster)) if (name !== challenger) add('siblings', challenger, name, 'small', 97401, 12)
    // Learned-gate siblings meet the same incumbent and unseen opponents on the
    // same seeds as the challenger, so the two kinds of gate can be compared.
    for (const name of Object.keys(chosen.roster)) if (name.startsWith('Learned')) {
      add('direct', name, incumbent, 'small', 97001, 36, i => kinds[i % 3])
      for (const opponent of Object.keys(unseen)) add('unseen', name, opponent, 'small', 97301, 12)
    }
    // The same player with faster large-map farming: fewer early kills, more Penta Shots?
    if (chosen.farmer) {
      roster.Farmer = chosen.farmer
      for (const player of [challenger, 'Farmer']) for (const opponent of ['Relay', incumbent]) add('full farming', player, opponent, 'full', 97601, 6)
    }
  } else if (stage === 'confirm' || stage === 'confirm2') {
    // Verification suggested the learned-gate sibling is stronger than the
    // challenger. That was not the question verification was set up to answer,
    // so it is tested here on seeds nothing has touched. Captain is the sibling
    // that tied the challenger in selection. Captain2 is the learned gate
    // retrained on the challenger's own skills with larger maps in training,
    // after the first one proved weaker on the full map.
    const second = stage === 'confirm2', [near, far] = second ? [100001, 100101] : [99001, 99101]
    learner = second ? 'Captain2' : 'Captain'
    roster[learner] = second ? load('models/captain2.json') : chosen.roster.Learned
    for (const player of [learner, challenger]) {
      for (const opponent of ['Relay', 'Sentry', 'Rusher', incumbent]) add('small', player, opponent, 'small', near, 36, i => kinds[i % 3])
      for (const opponent of ['Relay', incumbent]) add('full', player, opponent, 'full', far, 10)
    }
    add('small direct', learner, challenger, 'small', near, 36, i => kinds[i % 3])
    add('full direct', learner, challenger, 'full', far, 10)
  } else throw Error('Expected selection, final, verify, confirm or confirm2')
}

const jobs = plan.map(({ player, opponent, map, seed, seat, condition }) => {
  const { options, limit } = conditions(seed, map, condition)
  return { kind: 'play', options, limit, policies: seat ? [roster[opponent], roster[player]] : [roster[player], roster[opponent]] }
})
let games
const usage = await withPool(async play => { games = await play(jobs) })
const records = games.map((game, i) => ({ ...plan[i], ...record(game, plan[i].seat, jobs[i].limit) }))
// Saved at once, so a mistake in the summaries below can never cost the games.
writeFileSync(here('runs/s5/series5-' + stage + '-records.json'), JSON.stringify(records))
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
  report.ranking = candidates.map(player => {
    const mine = records.filter(r => r.player === player)
    const versus = ['Relay', 'Sentry', 'Rusher', incumbent].map(o => interval([...bySeed(mine.filter(r => r.opponent === o)).values()]).mean)
    // Half the overall score, half the weakest matchup, as in Series 03 and 04.
    return { player, ...tally(mine), score: .5 * interval([...bySeed(mine).values()]).mean + .5 * Math.min(...versus), versus }
  }).sort((a, b) => b.score - a.score)
  for (const r of report.ranking) console.log(r.player.padEnd(18), 'score', r.score.toFixed(3), 'W/L/D', r.win, r.loss, r.draw, 'vs', r.versus.map(v => v.toFixed(2)).join(' '))
} else if (stage === 'final') {
  report.challenger = challenger
  report.incumbent = incumbent
  const of = (panel, player) => records.filter(r => r.panel === panel && r.player === player)
  const direct = panel => interval([...bySeed(of(panel, challenger)).values()])
  report.paired = ['small', 'full'].map(panel => ({ panel, result: paired(of(panel, challenger), of(panel, incumbent)),
    margin: paired(of(panel, challenger), of(panel, incumbent), r => r.xp[0] - r.xp[1]), direct: direct(panel + ' direct'),
    conditions: panel === 'small' ? kinds.map(k => ({ condition: k, result: paired(of(panel, challenger).filter(r => r.condition === k), of(panel, incumbent).filter(r => r.condition === k)),
      direct: interval([...bySeed(of('small direct', challenger).filter(r => r.condition === k)).values()]) })) : [] }))
  const [small, full] = report.paired
  // Fixed before any of these seeds were played. The challenger must be clearly
  // better against the same opponents on the small map, must not lose to the
  // incumbent head to head on either map, and must not go backwards on the full
  // map. Amended on 2026-12-12 at 05:10, still before any evaluation game: the
  // first version also demanded a clear head-to-head win, but pilot games on
  // training seeds showed two cautious players mostly draw with each other.
  report.rule = 'small: paired gain clearly above zero · head to head not below zero on both maps · full: paired gain above -0.1'
  report.promote = small.result.low > 0 && small.direct.mean >= 0 && full.direct.mean >= 0 && full.result.mean > -.1
  for (const p of report.paired) console.log('paired', p.panel, 'gain', p.result.mean.toFixed(2), '[' + p.result.low.toFixed(2) + ', ' + p.result.high.toFixed(2) + ']',
    '· head-to-head', p.direct.mean.toFixed(2), '[' + p.direct.low.toFixed(2) + ', ' + p.direct.high.toFixed(2) + ']', 'on', p.result.seeds, 'seeds')
  console.log('promote', report.promote)
}
if (learner) {
  const of = (panel, player) => records.filter(r => r.panel === panel && r.player === player)
  report.challenger = learner
  report.incumbent = challenger
  report.paired = ['small', 'full'].map(panel => ({ panel, result: paired(of(panel, learner), of(panel, challenger)),
    margin: paired(of(panel, learner), of(panel, challenger), r => r.xp[0] - r.xp[1]), direct: interval([...bySeed(of(panel + ' direct', learner)).values()]), conditions: [] }))
  const [small, full] = report.paired
  // Written before any seed of the stage was played, and the same for both
  // stages. The learned gate replaces the challenger as the pick only if it
  // clearly wins head to head on the small map, is no worse against the same
  // opponents, and does not lose on the full map.
  report.rule = 'small: head to head clearly above zero and paired gain not below zero · full: head to head not below zero and paired gain above -0.1'
  report.promote = small.direct.low > 0 && small.result.mean >= 0 && full.direct.mean >= 0 && full.result.mean > -.1
  for (const p of report.paired) console.log('paired', p.panel, 'gain', p.result.mean.toFixed(2), '[' + p.result.low.toFixed(2) + ', ' + p.result.high.toFixed(2) + ']',
    '· head-to-head', p.direct.mean.toFixed(2), '[' + p.direct.low.toFixed(2) + ', ' + p.direct.high.toFixed(2) + ']', 'on', p.result.seeds, 'seeds')
  console.log(learner, 'replaces', challenger, ':', report.promote)
}
writeFileSync(here('dashboard/series5-' + stage + '.json'), JSON.stringify(report))
console.log('games', records.length, 'ticks', usage.ticks, 'seconds', (usage.ms / 1000).toFixed(1), 'workers', usage.workers)
