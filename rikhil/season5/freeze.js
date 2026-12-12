// Freezes Series 05 candidates for selection, then names the challenger.
// node season5/freeze.js candidates <generations…> [captain] [large]   writes runs/s5/cand/*.json and prints them
// node season5/freeze.js challenger            writes models/vanguard.json and models/challenger5.json
// node season5/freeze.js captain2              writes models/captain2.json from the second Captain run
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const [action] = process.argv.slice(2)
if (action === 'candidates') {
  const relay = load('dashboard/relay.json')
  // Large-map farming found by the solo time-to-Penta search, if it is to be used.
  // The target priorities it searched apply on large maps only.
  const full = process.argv.includes('large') ? load('dashboard/farm-full.json').weights : null
  const large = weights => full ? { ...weights, farmLarge: full.farmLarge, vanguardLarge: full.vanguard } : weights
  // Base is Vanguard before any search. Each Champion is the evolution's mean at
  // a generation it saved, chosen beforehand on training seeds.
  const generations = process.argv.slice(3).map(Number).filter(Boolean)
  const out = { Base: { ...relay, vanguard: {} } }
  for (const g of generations) out['Champion' + g] = large(load('runs/s5/fame-' + String(g).padStart(3, '0') + '.json'))
  if (process.argv.includes('captain')) {
    // The learned gate on the skills it trained with, and moved onto the first champion's.
    const net = { hidden: 64, every: 15, theta: load('runs/s5/captain.json').theta.map(v => Number(v.toPrecision(7))) }
    writeFileSync(here('runs/s5/captain-net.json'), JSON.stringify(net))
    out.Captain = { ...large(load('runs/s5/captain-skills.json')), captain: net }
    out['Captain' + generations[0]] = { ...out['Champion' + generations[0]], captain: net }
  }
  mkdirSync(here('runs/s5/cand/'), { recursive: true })
  for (const [name, weights] of Object.entries(out)) writeFileSync(here('runs/s5/cand/' + name + '.json'), JSON.stringify(weights))
  console.log(Object.keys(out).map(name => 'runs/s5/cand/' + name + '.json').join(' '))
} else if (action === 'challenger') {
  // Fixed before selection ran: the top-ranked candidate goes forward as Vanguard.
  const ranking = load('dashboard/series5-selection.json').ranking, top = ranking[0].player
  const weights = load('runs/s5/cand/' + top + '.json'), roster = { Vanguard: weights }
  // Siblings for verification: the unsearched Base, and the best candidate of
  // the other kind (learned gate or evolved rules).
  if (top !== 'Base') roster.Base = load('runs/s5/cand/Base.json')
  const other = ranking.find(r => r.player !== 'Base' && r.player.startsWith('Captain') !== top.startsWith('Captain'))
  if (other) roster[other.player.startsWith('Captain') ? 'Learned' : 'Rules'] = load('runs/s5/cand/' + other.player + '.json')
  // Added after selection tied exactly between evolved rules and a learned gate:
  // the learned gate on the chosen skills too. It was not in selection, so it is
  // measured in verification for information only.
  if (!top.startsWith('Captain') && existsSync(here('runs/s5/captain-net.json'))) roster.LearnedOnPick = { ...weights, captain: load('runs/s5/captain-net.json') }
  for (const file of ['models/vanguard.json', 'dashboard/vanguard.json']) writeFileSync(here(file), JSON.stringify(weights))
  if (existsSync(here('runs/s5/captain-net.json'))) for (const file of ['models/captain.json', 'dashboard/captain.json']) writeFileSync(here(file), JSON.stringify(load('runs/s5/captain-net.json')))
  // Farmer is the same player with the large-map farming numbers from the solo
  // time-to-Penta search. It is measured separately on the full map, not promoted.
  const full = existsSync(here('dashboard/farm-full.json')) ? load('dashboard/farm-full.json').weights : null
  const farmer = full ? { ...weights, farmLarge: full.farmLarge, vanguardLarge: full.vanguard } : null
  if (farmer) writeFileSync(here('models/vanguard-farmer.json'), JSON.stringify(farmer))
  writeFileSync(here('models/challenger5.json'), JSON.stringify({ name: 'Vanguard', pick: top, siblings: Object.keys(roster).slice(1), other: other?.player ?? null, roster, farmer }))
  console.log('challenger Vanguard is', top, '· siblings', Object.keys(roster).slice(1).join(', '))
} else if (action === 'captain2') {
  // The retrained learned gate on Vanguard's own skills, frozen for its confirmation stage.
  const net = { hidden: 64, every: 15, theta: load('runs/s5/captain2.json').theta.map(v => Number(v.toPrecision(7))) }
  const weights = { ...load('models/vanguard.json'), captain: net }
  for (const file of ['models/captain2.json', 'dashboard/captain2.json']) writeFileSync(here(file), JSON.stringify(weights))
  console.log('froze Captain2 at iteration', load('runs/s5/captain2.json').iteration)
} else throw Error('Expected candidates, challenger or captain2')
