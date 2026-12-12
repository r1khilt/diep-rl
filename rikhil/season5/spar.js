// PPO league self-play for Gunner, in lab duels at chosen levels. It starts
// from a clone of the scripted fighter, then learns against itself, its past
// snapshots and four scripted fighters. Gradients are computed in parallel over
// shared memory. Training seeds start at 3,000,000. Resumable.
// node season5/spar.js [iterations=600] [--fresh]   ·   touch runs/s5/STOP-GUNNER to finish early
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { withPool } from '../season4/pool.js'
import { rng } from '../sim/engine.js'
import { init, optimizer, imitate, step, shuffled } from '../season4/net.js'
import { shape, inputs, moves } from './gunner.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const iterations = Number(process.argv[2] ?? 600), fresh = process.argv.includes('--fresh')
const c = { hidden: 64, games: 192, limit: 1200, gamma: .99, lambda: .95, clip: .2, entropy: .001, value: 1, warmup: 4,
  rate: 2.5e-4, epochs: 3, minibatch: 8192, maxNorm: .5, snapshot: 10, monitor: 10, pool: 16 }
const L = shape(c.hidden)
const relay = load('dashboard/relay.json'), always = { press: -9, hold: -9, latePress: -9 }
// Every lab player is told to fight on sight, so the duel tests fighting only.
const brawl = { ...relay, vanguard: always }
const fixed = { Vanguard: brawl, Sentry: { ...relay, sentry: always }, Relay: relay,
  Rusher: { ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, engage: 2000 }, combat: { ...relay.compact.combat, range: 200, pressure: 2 } } } }
const gunner = (theta, critic) => ({ ...brawl, gunner: { hidden: c.hidden, theta, critic } })
const levels = [5, 8, 12, 16, 20, 25, 30, 37, 45]

mkdirSync(here('runs/s5/'), { recursive: true })
const file = here('runs/s5/gunner.json'), stop = here('runs/s5/STOP-GUNNER')
if (existsSync(stop)) rmSync(stop)
let state = !fresh && existsSync(file) ? load('runs/s5/gunner.json') : null
const random = rng(7310 + (state?.iteration ?? 0))
const pick = xs => xs[Math.floor(random() * xs.length)]
function world(seed) {
  const base = pick(levels), other = Math.max(1, Math.min(45, base + pick([-2, -1, 0, 0, 0, 1, 2])))
  const options = { seed, side: 3000, shapes: random() < .5 ? 0 : 18, startLevels: random() < .5 ? [base, other] : [other, base] }
  if (random() < .25) Object.assign(options, { inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
  if (random() < .25) for (const key of ['movementScale', 'reloadScale', 'projectileSpeedScale', 'damageScale']) options[key] = .95 + .1 * random()
  return options
}
const save = () => {
  const plain = a => ({ m: [...a.m], v: [...a.v], t: a.t })
  for (const [target, value] of [[file, { ...state, theta: [...state.theta], critic: [...state.critic], adam: plain(state.adam), judge: plain(state.judge) }],
    [here('dashboard/gunner-log.json'), { config: c, inputs, opponents: Object.keys(fixed), iteration: state.iteration, games: state.games,
      ticks: state.ticks, seconds: state.seconds, clone: state.clone, snapshots: state.pool.map(p => p.iteration), history: state.history }]]) {
    writeFileSync(new URL(target.href + '.tmp'), JSON.stringify(value))
    renameSync(new URL(target.href + '.tmp'), target)
  }
}

await withPool(async (play, usage) => {
  if (!state) {
    // Clone the scripted fighter: same scene in, same intent out, scripted aim.
    const names = Object.keys(fixed)
    const demos = await play(Array.from({ length: 256 }, (_, i) => ({ kind: 'spar', options: world(2_900_000 + i), limit: c.limit,
      seats: i % 2 ? [{ weights: fixed[names[i % 4]] }, { weights: brawl, teach: true }] : [{ weights: brawl, teach: true }, { weights: fixed[names[i % 4]] }] })))
    const parts = demos.flatMap(d => d.learners.filter(Boolean)), total = parts.reduce((s, p) => s + p.act.length, 0)
    const obs = new Float32Array(total * inputs), labels = new Uint8Array(total)
    let at = 0
    for (const p of parts) { obs.set(p.obs, at * inputs); labels.set(p.act, at); at += p.act.length }
    const theta = init(L, rng(11))
    const fit = imitate(L, theta, optimizer(L), obs, labels, { epochs: 12, minibatch: 512, rate: 1e-3, maxNorm: 5, smoothing: .08 }, random)
    state = { iteration: 0, games: 0, ticks: 0, seconds: 0, theta, critic: init(L, rng(12)), adam: optimizer(L), judge: optimizer(L), pool: [], rating: {}, history: [],
      clone: { decisions: total, agreement: fit.agreement } }
    console.log('cloned the scripted fighter from', total, 'decisions · agreement', (100 * fit.agreement).toFixed(1) + '%')
  } else for (const key of ['adam', 'judge']) state[key] = { m: Float64Array.from(state[key].m), v: Float64Array.from(state[key].v), t: state[key].t }
  // Weights live in shared memory so gradient workers always read the latest.
  const theta = new Float32Array(new SharedArrayBuffer(4 * L.size)), critic = new Float32Array(new SharedArrayBuffer(4 * L.size))
  theta.set(state.theta); critic.set(state.critic)
  state.theta = theta; state.critic = critic
  const rated = id => state.rating[id] ?? .5
  const weighted = ids => {
    const weights = ids.map(id => (1 - rated(id)) ** 2 + .05)
    let v = random() * weights.reduce((a, b) => a + b, 0)
    for (const [i, weight] of weights.entries()) if ((v -= weight) <= 0) return ids[i]
    return ids.at(-1)
  }
  const share = typed => { const copy = new typed.constructor(new SharedArrayBuffer(typed.byteLength)); copy.set(typed); return copy }

  for (let n = 0; n < iterations && !existsSync(stop); n++) {
    const started = performance.now(), frozen = Float32Array.from(theta), judging = Float32Array.from(critic)
    const jobs = [], meta = []
    for (let g = 0; g < c.games; g++) {
      const kind = random(), me = { weights: gunner(frozen, judging), learn: true, sample: Math.floor(random() * 2 ** 31) }
      let other, id
      if (kind < .35 || (kind < .6 && !state.pool.length)) { id = 'self'; other = { weights: gunner(frozen, judging), learn: true, sample: Math.floor(random() * 2 ** 31) } }
      else if (kind < .6) {
        id = weighted(state.pool.map(p => 'snapshot ' + p.iteration))
        other = { weights: gunner(state.pool.find(p => 'snapshot ' + p.iteration === id).theta), sample: Math.floor(random() * 2 ** 31) }
      } else { id = weighted(Object.keys(fixed)); other = { weights: fixed[id] } }
      const seat = random() < .5 ? 0 : 1
      jobs.push({ kind: 'spar', options: world(3_000_000 + state.games + g), limit: c.limit, seats: seat ? [other, me] : [me, other] })
      meta.push({ id, seat })
    }
    const games = await play(jobs)
    const total = games.reduce((s, g) => s + g.learners.reduce((t, l) => t + (l ? l.act.length : 0), 0), 0)
    const batch = { obs: new Float32Array(new SharedArrayBuffer(4 * total * inputs)), act: new Uint8Array(new SharedArrayBuffer(total)),
      logp: new Float32Array(new SharedArrayBuffer(4 * total)), adv: new Float32Array(new SharedArrayBuffer(4 * total)), ret: new Float32Array(new SharedArrayBuffer(4 * total)) }
    const tally = {}, used = Array(moves + L.groups[1]).fill(0)
    let at = 0, returns = 0, episodes = 0
    games.forEach((game, i) => {
      const { id, seat } = meta[i], outcome = seat ? -game.result : game.result
      const t = tally[id] ??= { win: 0, loss: 0, draw: 0 }
      t[outcome > 0 ? 'win' : outcome < 0 ? 'loss' : 'draw']++
      if (id !== 'self') state.rating[id] = .9 * rated(id) + .1 * (outcome + 1) / 2
      for (const learner of game.learners) {
        if (!learner) continue
        const steps = learner.act.length
        let advantage = 0
        for (let s = steps - 1; s >= 0; s--) {
          const next = s + 1 < steps ? learner.val[s + 1] : 0
          advantage = learner.rew[s] + c.gamma * next - learner.val[s] + c.gamma * c.lambda * advantage
          batch.adv[at + s] = advantage
          batch.ret[at + s] = advantage + learner.val[s]
          used[learner.act[s] % moves]++
          used[moves + Math.floor(learner.act[s] / moves)]++
        }
        batch.obs.set(learner.obs, at * inputs); batch.act.set(learner.act, at); batch.logp.set(learner.logp, at)
        returns += learner.rew.reduce((a, b) => a + b, 0)
        episodes++
        at += steps
      }
    })
    let mean = 0, spread = 0
    for (let i = 0; i < total; i++) mean += batch.adv[i] / total
    for (let i = 0; i < total; i++) spread += (batch.adv[i] - mean) ** 2 / total
    for (let i = 0; i < total; i++) batch.adv[i] = (batch.adv[i] - mean) / (Math.sqrt(spread) + 1e-8)

    // Parallel PPO: every worker takes one shard of each minibatch.
    const shared = { theta: theta.buffer, critic: critic.buffer, obs: batch.obs.buffer, act: batch.act.buffer, logp: batch.logp.buffer, adv: batch.adv.buffer, ret: batch.ret.buffer }
    const warm = state.iteration < c.warmup, settings = { ...c }, loss = { policy: 0, value: 0, entropy: 0, kl: 0, clipped: 0 }
    const sum = new Float64Array(L.size), judged = new Float64Array(L.size)
    let seen = 0
    for (let epoch = 0; epoch < c.epochs; epoch++) {
      shared.order = share(shuffled(total, random)).buffer
      for (let start = 0; start < total; start += c.minibatch) {
        const end = Math.min(total, start + c.minibatch), size = end - start, shards = Math.min(usage.workers, Math.ceil(size / 512))
        const parts = await play(Array.from({ length: shards }, (_, k) => ({ kind: 'grad', L, c: settings, shared,
          from: start + Math.floor(k * size / shards), to: start + Math.floor((k + 1) * size / shards) })))
        sum.fill(0); judged.fill(0)
        for (const part of parts) {
          for (let i = 0; i < L.size; i++) { sum[i] += part.sum[i]; judged[i] += part.judged[i] }
          for (const key in loss) loss[key] += part.stats[key]
        }
        // The critic learns first. The cloned actor waits until its values mean something.
        step(L, critic, state.judge, judged, size, c)
        if (!warm) step(L, theta, state.adam, sum, size, c)
        seen += size
      }
    }
    for (const key in loss) loss[key] /= seen

    state.iteration++
    state.games += games.length
    const ticks = games.reduce((s, g) => s + g.ticks, 0)
    state.ticks += ticks
    if (state.iteration % c.snapshot === 0) {
      state.pool.push({ iteration: state.iteration, theta: [...theta] })
      if (state.pool.length > c.pool) state.pool.splice(1 + Math.floor(random() * (state.pool.length - 2)), 1)
    }
    const row = { iteration: state.iteration, games: state.games, samples: total, reward: returns / episodes, tally,
      moves: used.slice(0, moves).map(v => v / total), aims: used.slice(moves).map(v => v / total), entropy: loss.entropy, kl: loss.kl, valueLoss: loss.value }
    if (state.iteration % c.monitor === 0) {
      // Greedy play at even levels on fixed training seeds. A progress signal only.
      const checks = ['Vanguard', 'Relay'].flatMap(name => [8, 16, 25, 37].flatMap(level => Array.from({ length: 8 }, (_, k) => ({ name, seat: k % 2,
        job: { kind: 'spar', options: { seed: 91901 + (k >> 1), side: 3000, shapes: 18, startLevels: [level, level] }, limit: c.limit,
          seats: k % 2 ? [{ weights: fixed[name] }, { weights: gunner([...theta]) }] : [{ weights: gunner([...theta]) }, { weights: fixed[name] }] } }))))
      const results = await play(checks.map(x => x.job))
      row.monitor = {}
      results.forEach((game, i) => {
        const outcome = checks[i].seat ? -game.result : game.result, m = row.monitor[checks[i].name] ??= { win: 0, loss: 0, draw: 0 }
        m[outcome > 0 ? 'win' : outcome < 0 ? 'loss' : 'draw']++
      })
    }
    state.seconds += (performance.now() - started) / 1000
    row.seconds = state.seconds
    state.history.push(row)
    save()
    console.log(state.iteration, 'reward', row.reward.toFixed(3), 'H', loss.entropy.toFixed(2), 'kl', loss.kl.toFixed(4), 'samples', total,
      'aims', row.aims.map(v => v.toFixed(2)).join(' '), '·', Object.entries(tally).map(([id, t]) => id.replace('snapshot ', 's').slice(0, 5) + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' | '),
      row.monitor ? '· monitor ' + Object.entries(row.monitor).map(([k, t]) => k + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' ') : '',
      '·', ((performance.now() - started) / 1000).toFixed(1) + 's')
  }
  console.log('stopped at iteration', state.iteration, 'games', state.games, 'ticks', state.ticks, 'seconds', Math.round(state.seconds))
})
