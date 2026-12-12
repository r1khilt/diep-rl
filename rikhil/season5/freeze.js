// Freezes Series 05 candidates for selection, then names the challenger.
// node season5/freeze.js candidates [gunner]   writes runs/s5/cand/*.json and prints them
// node season5/freeze.js challenger            writes models/vanguard.json and models/challenger5.json
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const [action, extra] = process.argv.slice(2)
if (action === 'candidates') {
  const relay = load('dashboard/relay.json')
  // Base is Vanguard before any search. Evolved is where the search ended.
  // Two earlier champions hedge against a noisy last generation.
  const out = { Base: { ...relay, vanguard: {} }, Evolved: load('runs/s5/vanguard-mean.json') }
  for (const file of readdirSync(here('runs/s5/')).filter(f => /^fame-\d+\.json$/.test(f)).sort().slice(-2))
    out['Champion' + Number(file.slice(5, 8))] = load('runs/s5/' + file)
  if (extra === 'gunner') {
    const net = { hidden: 64, theta: load('runs/s5/gunner.json').theta.map(v => Number(v.toPrecision(7))) }
    writeFileSync(here('runs/s5/gunner-net.json'), JSON.stringify(net))
    out['Evolved+Gunner'] = { ...out.Evolved, gunner: net }
    out['Base+Gunner'] = { ...out.Base, gunner: net }
  }
  mkdirSync(here('runs/s5/cand/'), { recursive: true })
  for (const [name, weights] of Object.entries(out)) writeFileSync(here('runs/s5/cand/' + name + '.json'), JSON.stringify(weights))
  console.log(Object.keys(out).map(name => 'runs/s5/cand/' + name + '.json').join(' '))
} else if (action === 'challenger') {
  // Fixed before selection ran: the top-ranked candidate goes forward as Vanguard.
  const ranking = load('dashboard/series5-selection.json').ranking, top = ranking[0].player
  const weights = load('runs/s5/cand/' + top + '.json'), roster = { Vanguard: weights }
  // Siblings for verification: the unsearched Base, and the best candidate of
  // the other kind (with or without the Gunner network).
  if (top !== 'Base') roster.Base = load('runs/s5/cand/Base.json')
  const other = ranking.find(r => r.player !== 'Base' && r.player.includes('Gunner') !== top.includes('Gunner'))
  if (other) roster[other.player.includes('Gunner') ? 'WithGunner' : 'WithoutGunner'] = load('runs/s5/cand/' + other.player + '.json')
  for (const file of ['models/vanguard.json', 'dashboard/vanguard.json']) writeFileSync(here(file), JSON.stringify(weights))
  if (existsSync(here('runs/s5/gunner-net.json'))) for (const file of ['models/gunner.json', 'dashboard/gunner.json']) writeFileSync(here(file), JSON.stringify(load('runs/s5/gunner-net.json')))
  writeFileSync(here('models/challenger5.json'), JSON.stringify({ name: 'Vanguard', pick: top, siblings: Object.keys(roster).slice(1), other: other?.player ?? null, roster }))
  console.log('challenger Vanguard is', top, '· siblings', Object.keys(roster).slice(1).join(', '))
} else throw Error('Expected candidates or challenger')
