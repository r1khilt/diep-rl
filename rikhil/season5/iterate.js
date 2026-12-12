// Policy iteration for Gunner with paired rollouts. PPO could not tell a good
// fight decision from a bad one through the noise of a whole duel. Here every
// alternative is replayed from the identical moment in the deterministic
// simulator and scored over the next 90 ticks, and the network is trained
// toward the choices that measured better. Then the improved network collects
// the next round. The simulator is used only to make training targets: the
// controller still acts on its own frames alone. Seeds start at 8,000,000.
// node season5/iterate.js [rounds=6] [duels per round=1400] [--fresh]   ·   touch runs/s5/STOP-ITERATE to finish early
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { withPool } from '../season4/pool.js'
import { rng } from '../sim/engine.js'
import { init, optimizer, imitate, distill } from '../season4/net.js'
import { shape, inputs, moves, aims } from './gunner.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const rounds = Number(process.argv[2] ?? 6), duels = Number(process.argv[3] ?? 1400), fresh = process.argv.includes('--fresh')
const c = { hidden: 64, every: 2, points: 5, alts: 8, hold: 6, window: 90, limit: 1200, heat: .08, margin: .02, epochs: 6, minibatch: 256, rate: 3e-4, maxNorm: 5 }
const L = shape(c.hidden), relay = load('dashboard/relay.json'), always = { press: -9, hold: -9, latePress: -9 }
const brawl = { ...relay, vanguard: always }
const fixed = { Vanguard: brawl, Sentry: { ...relay, sentry: always }, Relay: relay,
  Rusher: { ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, engage: 2000 }, combat: { ...relay.compact.combat, range: 200, pressure: 2 } } } }
const wrap = theta => ({ ...brawl, gunner: { hidden: c.hidden, every: c.every, theta } })
const file = here('runs/s5/iterate.json'), stop = here('runs/s5/STOP-ITERATE')
if (existsSync(stop)) rmSync(stop)
let state = !fresh && existsSync(file) ? load('runs/s5/iterate.json') : null
const random = rng(6502 + (state?.round ?? 0)), pick = xs => xs[Math.floor(random() * xs.length)]
function world(seed) {
  const level = pick([5, 8, 12, 16, 20, 25, 30, 37, 45]), other = Math.max(1, Math.min(45, level + pick([-2, -1, 0, 0, 0, 1, 2])))
  const options = { seed, side: 3000, shapes: random() < .5 ? 0 : 18, startLevels: random() < .5 ? [level, other] : [other, level] }
  if (random() < .25) Object.assign(options, { inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
  if (random() < .25) for (const key of ['movementScale', 'reloadScale', 'projectileSpeedScale', 'damageScale']) options[key] = .95 + .1 * random()
  return options
}
const save = () => {
  writeFileSync(file, JSON.stringify(state))
  writeFileSync(here('dashboard/gunner-pi.json'), JSON.stringify({ config: c, round: state.round, games: state.games, ticks: state.ticks, seconds: state.seconds, clone: state.clone, history: state.history }))
}

await withPool(async play => {
  // Greedy duels at even levels on fixed training seeds. A progress signal only.
  const check = async theta => {
    const list = ['Vanguard', 'Rusher', 'Relay'].flatMap(name => [8, 16, 25, 37].flatMap(level => Array.from({ length: 16 }, (_, k) => ({ name, seat: k % 2,
      options: { seed: 91901 + (k >> 1), side: 3000, shapes: 18, startLevels: [level, level] } }))))
    const games = await play(list.map(({ name, seat, options }) => ({ kind: 'spar', options, limit: c.limit,
      seats: seat ? [{ weights: fixed[name] }, { weights: wrap(theta) }] : [{ weights: wrap(theta) }, { weights: fixed[name] }] })))
    const out = {}
    games.forEach((game, i) => {
      const outcome = list[i].seat ? -game.result : game.result, t = out[list[i].name] ??= { win: 0, loss: 0, draw: 0, dealt: 0, taken: 0 }
      t[outcome > 0 ? 'win' : outcome < 0 ? 'loss' : 'draw']++
      t.dealt += game.dealt[list[i].seat] / 64; t.taken += game.dealt[1 - list[i].seat] / 64
    })
    state.ticks += games.reduce((s, g) => s + g.ticks, 0)
    return out
  }
  if (!state) {
    const names = Object.keys(fixed)
    const demos = await play(Array.from({ length: 256 }, (_, i) => {
      const seats = [{ weights: { ...brawl, gunner: { every: c.every } }, teach: true }, { weights: fixed[names[i % 4]] }]
      return { kind: 'spar', options: world(7_900_000 + i), limit: c.limit, seats: i % 2 ? seats.reverse() : seats }
    }))
    const parts = demos.flatMap(d => d.learners.filter(Boolean)), total = parts.reduce((s, p) => s + p.act.length, 0)
    const obs = new Float32Array(total * inputs), labels = new Uint8Array(total)
    let at = 0
    for (const p of parts) { obs.set(p.obs, at * inputs); labels.set(p.act, at); at += p.act.length }
    const theta = init(L, rng(11))
    const fit = imitate(L, theta, optimizer(L), obs, labels, { epochs: 12, minibatch: 512, rate: 1e-3, maxNorm: 5, smoothing: .02 }, random)
    state = { round: 0, games: 256, ticks: demos.reduce((s, d) => s + d.ticks, 0), seconds: 0, theta: [...theta], clone: { decisions: total, agreement: fit.agreement }, history: [], data: { obs: [], targets: [] } }
    state.history.push({ round: 0, states: 0, check: await check(state.theta) })
    console.log('clone agreement', (100 * fit.agreement).toFixed(1) + '% · check', JSON.stringify(state.history[0].check))
    save()
  }
  for (let n = 0; n < rounds && !existsSync(stop); n++) {
    const started = performance.now(), names = ['Vanguard', 'Vanguard', 'Vanguard', 'Sentry', 'Rusher', 'Rusher', 'Relay', 'self']
    const jobs = Array.from({ length: duels }, (_, i) => {
      const name = pick(names)
      return { kind: 'branch', options: world(8_000_000 + state.games + i), learner: wrap(state.theta), opponent: name === 'self' ? wrap(state.theta) : fixed[name],
        seat: i % 2, limit: c.limit, points: c.points, alts: c.alts, hold: c.hold, window: c.window, pick: Math.floor(random() * 2 ** 31) }
    })
    const results = await play(jobs)
    // Targets: a softmax over the measured gains of the options that were tried.
    let found = 0, better = 0, regret = 0, informative = 0
    for (const { states } of results) for (const s of states) {
      const row = Array(moves + aims).fill(NaN)
      let useful = false
      for (const [values, from, chosen] of [[s.move, 0, s.chosen[0]], [s.aim, moves, s.chosen[1]]]) {
        const tried = values.map((v, k) => [v, k]).filter(([v]) => !Number.isNaN(v)), top = Math.max(...tried.map(([v]) => v)), low = Math.min(...tried.map(([v]) => v))
        if (top - low < c.margin) continue
        useful = true
        const weights = tried.map(([v]) => Math.exp((v - top) / c.heat)), total = weights.reduce((a, b) => a + b, 0)
        tried.forEach(([, k], j) => { row[from + k] = weights[j] / total })
        if (top - values[chosen] > c.margin) better++
        regret += top - values[chosen]
      }
      found++
      if (!useful) continue
      informative++
      state.data.obs.push(...s.obs)
      state.data.targets.push(...row)
    }
    const theta = Float32Array.from(state.theta)
    const fit = distill(L, theta, optimizer(L), Float32Array.from(state.data.obs), Float32Array.from(state.data.targets), c, random)
    state.theta = [...theta]
    state.round++
    state.games += duels
    state.ticks += results.reduce((s, r) => s + r.simulated, 0)
    const row = { round: state.round, states: found, informative, kept: state.data.targets.length / (moves + aims), better: better / (2 * found), regret: regret / (2 * found), loss: fit.loss, check: await check(state.theta) }
    state.seconds += (performance.now() - started) / 1000
    row.seconds = state.seconds
    state.history.push(row)
    writeFileSync(here('runs/s5/pi-' + state.round + '.json'), JSON.stringify(wrap(state.theta)))
    save()
    console.log('round', state.round, 'states', found, 'informative', informative, 'a better choice existed in', (100 * row.better).toFixed(1) + '%', 'mean regret', row.regret.toFixed(4),
      '· check', Object.entries(row.check).map(([k, t]) => k + ' ' + t.win + '-' + t.loss + '-' + t.draw + ' (dealt ' + t.dealt.toFixed(2) + ' taken ' + t.taken.toFixed(2) + ')').join(' | '), '·', Math.round((performance.now() - started) / 1000) + 's')
  }
})
