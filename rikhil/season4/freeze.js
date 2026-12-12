// Turns training snapshots into frozen candidate files for selection, or names
// the challenger once selection has been run.
// node season4/freeze.js candidates [count=4]     writes runs/s4/rl/C###.json
// node season4/freeze.js challenger               writes models/challenger4.json
import { writeFileSync, copyFileSync } from 'node:fs'
import { here, load, commander } from './league.js'

const [action, arg] = process.argv.slice(2)
if (action === 'candidates') {
  const state = load('runs/s4/rl/state.json'), count = Number(arg ?? 4)
  const all = [...state.pool, { iteration: state.iteration, theta: state.theta }]
  const picks = new Map()
  for (let k = 1; k <= count; k++) {
    const p = all[Math.round(k * (all.length - 1) / count)]
    picks.set(p.iteration, p)
  }
  const files = ['runs/s4/rl/clone.json']
  for (const p of picks.values()) {
    const file = 'runs/s4/rl/C' + String(p.iteration).padStart(3, '0') + '.json'
    writeFileSync(here(file), JSON.stringify(commander([...p.theta])))
    files.push(file)
  }
  console.log(files.join(' '))
} else if (action === 'challenger') {
  // The rule was fixed before selection ran: the top-ranked candidate goes
  // forward. The roster keeps both new players so verification can compare them.
  const ranking = load('dashboard/series4-selection.json').ranking
  const best = ranking.find(r => r.player !== 'Sentry')
  const file = 'runs/s4/rl/' + best.player + '.json'
  copyFileSync(here(file), here('models/commander.json'))
  copyFileSync(here(file), here('dashboard/commander-model.json'))
  const name = ranking[0].player === 'Sentry' ? 'Sentry' : 'Commander'
  const roster = { Sentry: load('models/sentry.json'), Commander: load('models/commander.json') }
  writeFileSync(here('models/challenger4.json'), JSON.stringify({ name, commander: best.player, roster }))
  console.log('challenger', name, '· Commander is', best.player)
} else throw Error('Expected candidates or challenger')
