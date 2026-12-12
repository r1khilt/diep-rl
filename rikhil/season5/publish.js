// Writes the Series 05 manifest the dashboard reads: what ran overnight, the
// verdict and the caveats. Reads saved results only. node season5/publish.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const maybe = name => existsSync(here(name)) ? load(name) : null
const seeds = { selection: '95001+', final: '96001+', verify: '97001+', confirm: '99001+', confirm2: '100001+' }
const stages = Object.fromEntries(Object.keys(seeds).map(s => [s, load('dashboard/series5-' + s + '.json')]))
const second = load('dashboard/captain2-log.json'), redo = stages.confirm2, [near, far] = redo.paired
const evo = load('dashboard/vanguard-log.json'), captain = load('dashboard/captain-log.json'), pi = load('dashboard/gunner-pi.json'), signal = load('dashboard/gunner-signal.json')
const farm = load('dashboard/farm.json'), large = load('dashboard/farm-full.json'), probe = maybe('dashboard/exploit.json'), chosen = load('models/challenger5.json')
const { selection, final, verify, confirm } = stages, name = chosen.name, n = v => v.toLocaleString('en-US')
const row = (stage, panel, player, opponent) => stages[stage].summary.find(s => s.panel === panel && s.player === player && (!opponent || s.opponent === opponent))
const wld = s => s.win + '–' + s.loss + '–' + s.draw
const clock = t => [Math.floor(t / 1500), Math.floor(t / 25) % 60].map(v => String(v).padStart(2, '0')).join(':')
const range = s => (s.mean >= 0 ? '+' : '−') + Math.abs(s.mean).toFixed(2) + ' [' + s.low.toFixed(2) + ', ' + s.high.toFixed(2) + ']'
const rank = player => selection.ranking.find(r => r.player === player)
const [small, full] = final.paired, [again, wide] = confirm.paired
// Batches whose totals come from the run logs of 2026-12-12 rather than a saved file.
const logged = [['Gunner PPO, three runs', 53568, 54270000], ['lab checks, trials and pre-screens', 4700, null]]
const runs = [
  { stage: 'league evolution', seeds: 'training', games: evo.games, ticks: evo.ticks },
  { stage: 'Captain self-play', seeds: 'training', games: captain.games, ticks: captain.ticks },
  { stage: 'Captain2 self-play', seeds: 'training', games: second.games, ticks: second.ticks },
  ...logged.map(([stage, games, ticks]) => ({ stage, seeds: 'training', games, ticks })),
  { stage: 'Gunner paired rollouts', seeds: 'training', games: pi.games, ticks: pi.ticks },
  { stage: 'solo farming search', seeds: 'training', games: farm.usage.jobs, ticks: farm.usage.ticks },
  { stage: 'full-map farming search', seeds: 'training', games: large.usage.jobs, ticks: large.usage.ticks },
  ...(probe ? [{ stage: 'best-response probe', seeds: 'training, then 97501+', games: probe.usage.jobs, ticks: probe.usage.ticks }] : []),
  ...Object.entries(stages).map(([stage, d]) => ({ stage, seeds: seeds[stage], games: d.records.length, ticks: d.usage.ticks }))
]
const unseen = opponent => ['Vanguard', 'Commander'].map(player => player + ' ' + wld(row('verify', 'unseen', player, opponent))).join(', ')
const farmer = opponent => ['Vanguard', 'Farmer'].map(player => { const s = row('verify', 'full farming', player, opponent); return player + ' ' + wld(s) + ' with ' + s.penta + ' of ' + s.games + ' Penta Shots' }).join(', ')
const base = rank('Base'), top = rank(chosen.pick), learned = rank(chosen.other)
const film = maybe('runs/s5/episode6.json')
const manifest = {
  challenger: name, pick: chosen.pick, promote: final.promote, rule: final.rule,
  verdict: final.promote ? name + ' replaces Commander as the pick' : 'Commander stays the pick',
  runs, games: runs.reduce((s, r) => s + r.games, 0), ticks: runs.reduce((s, r) => s + (r.ticks ?? 0), 0),
  film: film && { meta: 'Series 05 · ' + Math.round(film.frames.length / 25 + 2.6) + ' sec', note: 'Verification seed ' + film.seed + '. ' + name + ' is ' +
    (film.frames.at(-2).players[0][4] - film.frames.at(-2).players[1][4]) + ' levels ahead of Commander when it wins by knockout at ' + clock(film.ticks) + '. Drawn from simulator telemetry at 4× speed.' },
  story: [
    'The simulator got about four times faster. The upstream collision grid cleared a 16.8 MB bitset every tick. Clearing only the words that were set gives identical games and lets all cores work: about 57,000 ticks per second instead of 15,000.',
    'Vanguard is Sentry rebuilt for search, with a tick-by-tick model of its own motion for dodging bullets. A league evolution tuned 71 of its numbers over ' + evo.generation + ' generations and ' + n(evo.games) + ' games, against six fixed players and its own earlier champions. On selection seeds the unsearched Vanguard went ' + wld(base) + ' and the chosen generation ' + wld(top) + '.',
    'A quarter of the evolution’s games started at level 30 or 45, so the late game was trained too. On the full map ' + name + ' beat Relay ' + wld(row('final', 'full', name, 'Relay')) + ' in the final comparison.',
    'Farming alone, a separate search raised XP at three minutes on the small map from ' + n(farm.held.before.score) + ' to ' + n(farm.held.after.score) + ' on 24 held-back seeds. On the full map the median time to a finished Penta Shot fell from ' + clock(large.held.before.medianPenta) + ' to ' + clock(large.held.after.medianPenta) + ' on ' + large.held.after.runs + ' held-back seeds.',
    'Those full-map farming numbers trade early knockouts for levels, so they are kept as a separate player, Farmer. On fresh full-map seeds against Relay: ' + farmer('Relay') + '. Against Commander: ' + farmer('Commander') + '.',
    'Learning the fight with a network (Gunner) did not work in three attempts. In ' + n(signal.moments) + ' replayed fight moments, one choice moved the next 3.6 seconds by about 0.01 of a health bar against a spread of ' + signal.noise.toFixed(2) + '.',
    'Learning the fight-or-farm decision (Captain) did train, over ' + captain.iteration + ' iterations and ' + n(captain.games) + ' games. It tied the evolved rules exactly on selection seeds, ' + wld(learned) + ' against ' + wld(top) + '. The code committed beforehand broke the tie by list order and sent the rules forward.',
    'Verification then hinted that Captain was the stronger one, so that was tested on new seeds under a rule written first. It did not hold: head to head Captain went ' + wld(row('confirm', 'small direct', 'Captain')) + ' against ' + name + ' on the small map and ' + wld(row('confirm', 'full direct', 'Captain')) + ' on the full map, and it was worse against the same opponents on the full map, ' + range(wide.result) + '.',
    'Captain was then retrained on ' + name + '’s own skills with medium and full maps in training, for ' + second.iteration + ' iterations and ' + n(second.games) + ' games, and judged by the same rule on new seeds. Captain2 is no longer behind anywhere: head to head ' + wld(row('confirm2', 'small direct', 'Captain2')) + ' on the small map and ' + wld(row('confirm2', 'full direct', 'Captain2')) + ' on the full map, and ' + range(near.result) + ' against the same opponents. The rule asks for a clear head-to-head win and that interval is ' + range(near.direct) + ', so ' + name + ' stays the pick.'
  ],
  caveats: [
    'Every game ran in the local simulator. There is no measured link to live play and no claim of optimal play.',
    'Against Commander head to head, ' + name + ' went ' + wld(row('final', 'small direct', name)) + ' on the small map and ' + wld(row('final', 'full direct', name)) + ' on the full map in the final comparison. On the full map that score is ' + range(full.direct) + ', which includes zero.',
    'Against Sentry most games are still draws: ' + wld(row('final', 'small', name, 'Sentry')) + ' on the small map. Two cautious players often cannot finish each other.',
    'Opponents nothing trained against, in verification: Charger ' + unseen('Charger') + '. Sniper ' + unseen('Sniper') + '. Hunter ' + unseen('Hunter') + '.',
    ...(probe ? ['A search over Relay’s family for the opponent that does best against ' + name + ' ended on one that went ' + wld(probe.fresh.target) + ' against it on fresh seeds, and ' + wld(probe.fresh.Commander) + ' against Commander. This says how a tuned opponent of that kind does. It does not show ' + name + ' cannot be beaten.'] : []),
    'Captain2 may well be the better player. Across its four small-map opponents in the second confirmation it lost ' + ['Relay', 'Sentry', 'Rusher', 'Commander'].reduce((t, o) => t + row('confirm2', 'small', 'Captain2', o).loss, 0) + ' of 288 games where ' + name + ' lost ' + ['Relay', 'Sentry', 'Rusher', 'Commander'].reduce((t, o) => t + row('confirm2', 'small', name, o).loss, 0) + ', and it reached 1,000 shape XP first more often in every matchup. It did not clear the bar, so that is a lead, not a result.',
    'The generation that looked best on training seeds, 72, was the weaker of the two on selection seeds. The chosen one was picked by rank on 16 seeds, and part of that is luck. The final, verification and confirmation seeds were untouched by the choice.',
    'Most games still end by knockout before level 45. ' + name + ' completed Penta Shot in ' + final.summary.filter(s => s.player === name).reduce((t, s) => t + s.penta, 0) + ' of ' + final.summary.filter(s => s.player === name).reduce((t, s) => t + s.games, 0) + ' final games.',
    'The full-map panels use 10 seeds each. Their intervals are wide.'
  ]
}
writeFileSync(here('dashboard/series5.json'), JSON.stringify(manifest))
console.log(manifest.verdict, '·', n(manifest.games), 'games ·', Math.round(manifest.ticks / 1e6), 'million ticks')
