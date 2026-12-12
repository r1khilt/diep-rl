// Writes the Series 04 manifest the dashboard reads: what was run, the verdict
// and the caveats. Reads saved results only. node season4/publish.js
import { writeFileSync } from 'node:fs'
import { here, load } from './league.js'

const stages = Object.fromEntries(['selection', 'final', 'verify'].map(s => [s, load('dashboard/series4-' + s + '.json')]))
const bank = load('dashboard/bank.json'), log = load('dashboard/commander.json'), film = load('runs/s4/episode5.json')
const { name, commander } = load('models/challenger4.json'), final = stages.final
const find = (stage, panel, player, opponent) => stages[stage].summary.find(s => s.panel === panel && s.player === player && s.opponent === opponent)
const wld = s => s.win + '–' + s.loss + '–' + s.draw
const direct = find('final', 'small', name, 'Relay'), rusher = find('verify', 'unseen', name, 'Rusher'), sibling = stages.verify.summary.find(s => s.panel === 'siblings')
// Development batches on training seeds, from the run logs of 2026-12-12.
const development = { diagnosis: 238, 'duel lab': 1588, 'duel lab sweeps': 2080, trials: 540, demonstrations: 400, 'trainer smoke test': 320 }
const runs = [
  ...Object.entries(development).map(([stage, games]) => ({ stage, seeds: 'training', games })),
  { stage: 'self-play training', seeds: 'training', games: log.games, ticks: log.ticks },
  { stage: 'replay bank', seeds: 'training', games: bank.usage.jobs, ticks: bank.usage.ticks },
  ...Object.entries(stages).map(([stage, d]) => ({ stage, seeds: { selection: '92001+', final: '93001+', verify: '94001+' }[stage], games: d.records.length, ticks: d.usage.ticks }))
]
const manifest = {
  challenger: name, snapshot: commander, promote: final.promote,
  verdict: final.promote ? name + ' replaces Relay as the pick' : 'Relay stays the default',
  runs, games: runs.reduce((s, r) => s + r.games, 0),
  film: { meta: 'Series 04 · ' + Math.round(film.frames.length / 25 + 2.6) + ' sec', title: 'Pick your fights',
    note: 'Verification seed ' + film.seed + '. ' + name + ' falls behind in the XP race, keeps its distance, then wins by knockout at ' +
      [Math.floor(film.ticks / 1500), Math.floor(film.ticks / 25) % 60].map(n => String(n).padStart(2, '0')).join(':') + '. Drawn from simulator telemetry at 4× speed.' },
  caveats: [
    'Every game ran in the local simulator. There is no measured link to live play and no claim of optimal play.',
    name + ' wins by knockouts, not by farming faster. It reached 1,000 shape XP first in only ' + direct.first1000 + ' of ' + direct.games + ' final small-map games against Relay.',
    'A crude close-range Rusher that nothing trained against held ' + name + ' to ' + wld(rusher) + ' over ' + rusher.games + ' games. Rushing is an open weakness.',
    'The learned gate is not shown to beat the hand-written rules. ' + sibling.player + ' against ' + sibling.opponent + ' went ' + wld(sibling) + ', and the interval includes zero.',
    'Self-play training showed no clear trend on its own progress checks. The snapshot from iteration ' + Number(commander.slice(1)) + ' was the best of six candidates on 16 selection seeds, so part of its selection score is luck.',
    'The rival-level estimate assumes the same Penta Shot build. Other tank classes are untested.',
    'Most games end by knockout before level 45. Completed Penta Shot upgrades are rare and counted separately in the tables.',
    'The full-map panels use 10 seeds each. Their intervals are wide.'
  ]
}
writeFileSync(here('dashboard/series4.json'), JSON.stringify(manifest))
console.log(manifest.verdict, '·', manifest.games, 'games in total')
