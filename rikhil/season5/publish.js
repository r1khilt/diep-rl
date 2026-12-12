// Writes the Series 05 manifest the dashboard reads: what ran overnight, the
// verdict and the caveats. Reads saved results only. node season5/publish.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const maybe = name => existsSync(here(name)) ? load(name) : null
const stages = Object.fromEntries(['selection', 'final', 'verify'].map(s => [s, load('dashboard/series5-' + s + '.json')]))
const evo = load('dashboard/vanguard-log.json'), captain = maybe('dashboard/captain-log.json'), pi = load('dashboard/gunner-pi.json'), signal = load('dashboard/gunner-signal.json')
const farm = load('dashboard/farm.json'), large = maybe('dashboard/farm-full.json'), probe = maybe('dashboard/exploit.json'), chosen = load('models/challenger5.json')
const { final, verify, selection } = stages, name = chosen.name
const row = (stage, panel, player, opponent) => stages[stage].summary.find(s => s.panel === panel && s.player === player && (!opponent || s.opponent === opponent))
const wld = s => s.win + '–' + s.loss + '–' + s.draw
const clock = t => [Math.floor(t / 1500), Math.floor(t / 25) % 60].map(n => String(n).padStart(2, '0')).join(':')
const range = s => (s.mean >= 0 ? '+' : '−') + Math.abs(s.mean).toFixed(2) + ' [' + s.low.toFixed(2) + ', ' + s.high.toFixed(2) + ']'
const [small, full] = final.paired, direct = row('final', 'small direct', name), far = row('final', 'full direct', name)
// Batches whose totals come from the run logs of 2026-12-12 rather than a saved file.
const logged = [['Gunner PPO, three runs', 53568, 54270000], ['lab checks, trials and pre-screens', 3900, null]]
const runs = [
  { stage: 'league evolution', seeds: 'training', games: evo.games, ticks: evo.ticks },
  ...(captain ? [{ stage: 'Captain self-play', seeds: 'training', games: captain.games, ticks: captain.ticks }] : []),
  ...logged.map(([stage, games, ticks]) => ({ stage, seeds: 'training', games, ticks })),
  { stage: 'Gunner paired rollouts', seeds: 'training', games: pi.games, ticks: pi.ticks },
  { stage: 'solo farming search', seeds: 'training', games: farm.usage.jobs, ticks: farm.usage.ticks },
  ...(large ? [{ stage: 'full-map farming search', seeds: 'training', games: large.usage.jobs, ticks: large.usage.ticks }] : []),
  ...(probe ? [{ stage: 'best-response probe', seeds: 'training, then 97501+', games: probe.usage.jobs, ticks: probe.usage.ticks }] : []),
  ...Object.entries(stages).map(([stage, d]) => ({ stage, seeds: { selection: '95001+', final: '96001+', verify: '97001+' }[stage], games: d.records.length, ticks: d.usage.ticks }))
]
const learned = chosen.pick.startsWith('Captain'), sibling = verify.summary.filter(s => s.panel === 'siblings')
const unseen = opponent => ['Vanguard', 'Commander'].map(player => player + ' ' + wld(row('verify', 'unseen', player, opponent))).join(', ')
const best = selection.ranking.find(r => r.player.startsWith('Captain')), rules = selection.ranking.find(r => r.player.startsWith('Champion'))
const manifest = {
  challenger: name, pick: chosen.pick, promote: final.promote, rule: final.rule,
  verdict: final.promote ? name + ' replaces Commander as the pick' : 'Commander stays the pick',
  runs, games: runs.reduce((s, r) => s + r.games, 0), ticks: runs.reduce((s, r) => s + (r.ticks ?? 0), 0),
  story: [
    'The simulator got about four times faster. The upstream collision grid cleared a 16.8 MB bitset every tick. Clearing only the words that were set gives identical games and lets all cores work: about 57,000 ticks per second instead of 15,000.',
    'Vanguard is Sentry rebuilt for search, with a tick-by-tick model of its own motion for dodging. A league evolution tuned 71 of its numbers over ' + evo.generation + ' generations and ' + evo.games.toLocaleString('en-US') + ' games, against six fixed players and its own earlier champions.',
    'A quarter of the evolution’s games started at level 30 or 45, so the late game was trained too. On training seeds the unsearched Vanguard drew all 12 full-map games with Commander.',
    'Farming alone, a separate search raised XP at three minutes on the small map from ' + farm.held.before.score.toLocaleString('en-US') + ' to ' + farm.held.after.score.toLocaleString('en-US') + ' on 24 held-back seeds.' +
      (large ? ' On the full map the median time to a finished Penta Shot went from ' + clock(large.held.before.medianPenta) + ' to ' + clock(large.held.after.medianPenta) + ' on ' + large.held.after.runs + ' held-back seeds.' : ''),
    'Learning the fight with a network (Gunner) did not work in three attempts. In ' + signal.moments.toLocaleString('en-US') + ' replayed fight moments, one choice moved the next 3.6 seconds by about 0.01 of a health bar against a spread of ' + signal.noise.toFixed(2) + '.',
    captain ? 'Learning the fight-or-farm decision (Captain) did train: in sampled play it came to beat the evolved rules it was cloned from. On selection seeds the best learned-gate candidate scored ' + best.score.toFixed(3) + ' and the best rules-only candidate ' + rules.score.toFixed(3) + '.' : '',
    'The candidate that went forward is ' + chosen.pick + (learned ? ', the learned gate.' : ', evolved rules without a network.')
  ].filter(Boolean),
  caveats: [
    'Every game ran in the local simulator. There is no measured link to live play and no claim of optimal play.',
    'Against Commander head to head, ' + name + ' went ' + wld(direct) + ' on the small map and ' + wld(far) + ' on the full map in the final comparison. Score per seed ' + range(small.direct) + ' and ' + range(full.direct) + '.',
    'Unseen opponents in verification: Charger ' + unseen('Charger') + '. Sniper ' + unseen('Sniper') + '. Hunter ' + unseen('Hunter') + '.',
    ...(probe ? ['A search over Relay’s family for the opponent that does best against ' + name + ' ended on one that went ' + wld(probe.fresh.target) + ' against it on fresh seeds, and ' + wld(probe.fresh.Commander) + ' against Commander. This says how a tuned opponent of that kind does. It does not show ' + name + ' cannot be beaten.'] : []),
    ...sibling.map(s => name + ' against ' + ({ Base: 'the unsearched Vanguard', Learned: 'the best learned-gate candidate', Rules: 'the best rules-only candidate' }[s.opponent] ?? s.opponent) + ' went ' + wld(s) + ' in verification.'),
    'The winning generation was picked on training seeds as the best of six, and then by rank on 16 selection seeds. Part of each choice is luck. The final and verification seeds were untouched by both.',
    'Most games still end by knockout before level 45. ' + name + ' completed Penta Shot in ' + final.summary.filter(s => s.player === name).reduce((t, s) => t + s.penta, 0) + ' of ' + final.summary.filter(s => s.player === name).reduce((t, s) => t + s.games, 0) + ' final games.',
    'The full-map panels use 10 seeds each. Their intervals are wide.'
  ]
}
writeFileSync(here('dashboard/series5.json'), JSON.stringify(manifest))
console.log(manifest.verdict, '·', manifest.games.toLocaleString('en-US'), 'games ·', Math.round(manifest.ticks / 1e6), 'million ticks')
