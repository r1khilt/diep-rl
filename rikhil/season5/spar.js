// PPO league self-play for the two Series 05 networks. Each starts as a clone
// of the scripted behaviour it replaces, then learns against itself, its past
// snapshots and fixed opponents. Actor and critic are separate networks and
// gradients are computed in parallel over shared memory. Resumable.
//   gunner   fight control, in lab duels at chosen levels. Seeds from 3,000,000.
//   captain  which skill to use, in full small-map games. Seeds from 7,000,000.
//            Needs runs/s5/captain-skills.json, the Vanguard it sits on.
//   captain2 the same, with medium and full maps in training. Seeds from 9,000,000.
//            Needs runs/s5/captain2-skills.json.
// node season5/spar.js <gunner|captain|captain2> [iterations=600] [--fresh]   ·   touch runs/s5/STOP-<TASK> to finish early
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { withPool } from '../season4/pool.js'
import { rng } from '../sim/engine.js'
import { init, optimizer, imitate, step, shuffled } from '../season4/net.js'
import { conditions } from '../season4/panel.js'
import * as Gunner from './gunner.js'
import * as Captain from './captain.js'
import { inputs as summary } from '../season4/commander.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const name = process.argv[2], iterations = Number(process.argv[3] ?? 600), fresh = process.argv.includes('--fresh')
const relay = load('dashboard/relay.json'), always = { press: -9, hold: -9, latePress: -9 }
const rusher = { ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, engage: 2000 }, combat: { ...relay.compact.combat, range: 200, pressure: 2 } } }
const base = { gamma: .99, lambda: .95, clip: .2, entropy: .001, value: 1, warmup: 4, rate: 1e-3, epochs: 4, minibatch: 4096, maxNorm: .5, snapshot: 10, monitor: 10, pool: 16 }
let random
const pick = xs => xs[Math.floor(random() * xs.length)]
const noise = options => {
  if (random() < .25) Object.assign(options, { inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
  if (random() < .25) for (const key of ['movementScale', 'reloadScale', 'projectileSpeedScale', 'damageScale']) options[key] = .95 + .1 * random()
  return options
}
const tasks = {
  gunner() {
    // Every lab player is told to fight on sight, so the duel tests fighting only.
    const brawl = { ...relay, vanguard: always }, levels = [5, 8, 12, 16, 20, 25, 30, 37, 45]
    const fixed = { Vanguard: brawl, Sentry: { ...relay, sentry: always }, Relay: relay, Rusher: rusher }
    const wrap = (theta, critic) => ({ ...brawl, gunner: { hidden: 64, every: 6, theta, critic } })
    return { L: Gunner.shape(64), inputs: Gunner.inputs, c: { ...base, gamma: .97, games: 320, limit: 1200 }, kind: 'spar', first: 3_000_000,
      teacher: { ...brawl, gunner: { every: 6 } }, fixed, wrap,
      world(seed) {
        const level = pick(levels), other = Math.max(1, Math.min(45, level + pick([-2, -1, 0, 0, 0, 1, 2])))
        return noise({ seed, side: 3000, shapes: random() < .5 ? 0 : 18, startLevels: random() < .5 ? [level, other] : [other, level] })
      },
      // Greedy play at even levels on fixed training seeds. A progress signal only.
      checks: theta => ['Vanguard', 'Relay'].flatMap(name => [8, 16, 25, 37].flatMap(level => Array.from({ length: 8 }, (_, k) => ({ name, seat: k % 2,
        options: { seed: 91901 + (k >> 1), side: 3000, shapes: 18, startLevels: [level, level] } })))) }
  },
  captain2: () => tasks.captain(true),
  captain(wide) {
    const skills = load(wide ? 'runs/s5/captain2-skills.json' : 'runs/s5/captain-skills.json')
    const fixed = { Vanguard: skills, Relay: relay, Legacy: load('dashboard/penta.json'), Sentry: load('models/sentry.json'), Commander: load('models/commander.json'), Rusher: rusher }
    const wrap = (theta, critic) => ({ ...skills, captain: { hidden: 64, every: 15, theta, critic } })
    return { L: Captain.shape(64), inputs: summary, c: { ...base, gamma: .995, entropy: .002, games: 240, limit: 4500 }, kind: 'league', first: wide ? 9_000_000 : 7_000_000,
      teacher: { ...skills, captain: { every: 15 } }, fixed, wrap,
      world(seed) {
        // The first Captain saw only the small map and was weaker on the full one.
        const size = wide ? random() : 0
        const options = noise({ seed, ...(size < .8 ? { side: 7000, shapes: 100 } : size < .92 ? { side: 12000, shapes: 290 } : { side: 22300, shapes: 1000 }) })
        if (options.side === 7000 && random() < .2) options.startLevel = pick([30, 45]) // late starts, as in the evolution
        return options
      },
      checks: theta => ['Vanguard', 'Commander', 'Rusher'].flatMap(name => Array.from({ length: 16 }, (_, k) => ({ name, seat: k % 2, options: conditions(91701 + (k >> 1), 'small', 'standard').options }))) }
  }
}
if (!tasks[name]) throw Error('Expected gunner, captain or captain2')
mkdirSync(here('runs/s5/'), { recursive: true })
const file = here('runs/s5/' + name + '.json'), stop = here('runs/s5/STOP-' + name.toUpperCase())
if (existsSync(stop)) rmSync(stop)
let state = !fresh && existsSync(file) ? load('runs/s5/' + name + '.json') : null
random = rng(7310 + (state?.iteration ?? 0))
const { L, inputs, c, kind, first, teacher, fixed, wrap, world, checks } = tasks[name]()
const plain = a => ({ m: [...a.m], v: [...a.v], t: a.t })
// Larger maps get the longer limits used in evaluation.
const limitOf = options => options.side > 20000 ? 24000 : options.side > 10000 ? 9000 : c.limit
const save = () => {
  for (const [target, value] of [[file, { ...state, theta: [...state.theta], critic: [...state.critic], adam: plain(state.adam), judge: plain(state.judge) }],
    [here('dashboard/' + name + '-log.json'), { config: c, inputs, groups: L.groups, opponents: Object.keys(fixed), iteration: state.iteration, games: state.games,
      ticks: state.ticks, seconds: state.seconds, clone: state.clone, snapshots: state.pool.map(p => p.iteration), history: state.history }]]) {
    writeFileSync(new URL(target.href + '.tmp'), JSON.stringify(value))
    renameSync(new URL(target.href + '.tmp'), target)
  }
}

await withPool(async (play, usage) => {
  if (!state) {
    // Clone the scripted behaviour: same summary in, same choice out.
    const names = Object.keys(fixed)
    const demos = await play(Array.from({ length: 256 }, (_, i) => {
      const seats = [{ weights: teacher, teach: true }, { weights: fixed[names[i % names.length]] }]
      const options = world(first - 100_000 + i)
      return { kind, options, limit: limitOf(options), seats: i % 2 ? seats.reverse() : seats }
    }))
    const parts = demos.flatMap(d => d.learners.filter(Boolean)), total = parts.reduce((s, p) => s + p.act.length, 0)
    const obs = new Float32Array(total * inputs), labels = new Uint8Array(total)
    let at = 0
    for (const p of parts) { obs.set(p.obs, at * inputs); labels.set(p.act, at); at += p.act.length }
    const theta = init(L, rng(11))
    const fit = imitate(L, theta, optimizer(L), obs, labels, { epochs: 12, minibatch: 512, rate: 1e-3, maxNorm: 5, smoothing: .08 }, random)
    state = { iteration: 0, games: 0, ticks: 0, seconds: 0, theta, critic: init(L, rng(12)), adam: optimizer(L), judge: optimizer(L), pool: [], rating: {}, history: [],
      clone: { decisions: total, agreement: fit.agreement } }
    console.log('cloned the scripted behaviour from', total, 'decisions · agreement', (100 * fit.agreement).toFixed(1) + '%')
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
  const sample = () => Math.floor(random() * 2 ** 31)

  for (let n = 0; n < iterations && !existsSync(stop); n++) {
    const started = performance.now(), frozen = Float32Array.from(theta), judging = Float32Array.from(critic)
    const jobs = [], meta = []
    for (let g = 0; g < c.games; g++) {
      const roll = random(), me = { weights: wrap(frozen, judging), learn: true, sample: sample() }
      let other, id
      if (roll < .35 || (roll < .6 && !state.pool.length)) { id = 'self'; other = { weights: wrap(frozen, judging), learn: true, sample: sample() } }
      else if (roll < .6) {
        id = weighted(state.pool.map(p => 'snapshot ' + p.iteration))
        other = { weights: wrap(state.pool.find(p => 'snapshot ' + p.iteration === id).theta), sample: sample() }
      } else { id = weighted(Object.keys(fixed)); other = { weights: fixed[id] } }
      const seat = random() < .5 ? 0 : 1
      const options = world(first + state.games + g)
      jobs.push({ kind, options, limit: limitOf(options), seats: seat ? [other, me] : [me, other] })
      meta.push({ id, seat })
    }
    const games = await play(jobs)
    const total = games.reduce((s, g) => s + g.learners.reduce((t, l) => t + (l ? l.act.length : 0), 0), 0)
    const batch = { obs: new Float32Array(new SharedArrayBuffer(4 * total * inputs)), act: new Uint8Array(new SharedArrayBuffer(total)),
      logp: new Float32Array(new SharedArrayBuffer(4 * total)), adv: new Float32Array(new SharedArrayBuffer(4 * total)), ret: new Float32Array(new SharedArrayBuffer(4 * total)) }
    const tally = {}, used = L.groups.map(size => Array(size).fill(0))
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
          let code = learner.act[s]
          for (const [k, size] of L.groups.entries()) { used[k][code % size]++; code = Math.floor(code / size) }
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
    const warm = state.iteration < c.warmup, loss = { policy: 0, value: 0, entropy: 0, kl: 0, clipped: 0 }
    const sum = new Float64Array(L.size), judged = new Float64Array(L.size)
    let seen = 0
    for (let epoch = 0; epoch < c.epochs; epoch++) {
      shared.order = share(shuffled(total, random)).buffer
      for (let start = 0; start < total; start += c.minibatch) {
        const end = Math.min(total, start + c.minibatch), size = end - start, shards = Math.min(usage.workers, Math.ceil(size / 512))
        const parts = await play(Array.from({ length: shards }, (_, k) => ({ kind: 'grad', L, c, shared,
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
      usage: used.map(group => group.map(v => v / total)), entropy: loss.entropy, kl: loss.kl, valueLoss: loss.value }
    if (state.iteration % c.monitor === 0) {
      const list = checks(), greedy = wrap([...theta])
      const results = await play(list.map(({ name, seat, options }) => ({ kind, options, limit: limitOf(options),
        seats: seat ? [{ weights: fixed[name] }, { weights: greedy }] : [{ weights: greedy }, { weights: fixed[name] }] })))
      row.monitor = {}
      results.forEach((game, i) => {
        const outcome = list[i].seat ? -game.result : game.result, m = row.monitor[list[i].name] ??= { win: 0, loss: 0, draw: 0 }
        m[outcome > 0 ? 'win' : outcome < 0 ? 'loss' : 'draw']++
      })
      state.ticks += results.reduce((s, g) => s + g.ticks, 0)
    }
    state.seconds += (performance.now() - started) / 1000
    row.seconds = state.seconds
    state.history.push(row)
    save()
    console.log(state.iteration, 'reward', row.reward.toFixed(3), 'H', loss.entropy.toFixed(2), 'kl', loss.kl.toFixed(4), 'samples', total,
      'use', row.usage.at(-1).map(v => v.toFixed(2)).join(' '), '·', Object.entries(tally).map(([id, t]) => id.replace('snapshot ', 's').slice(0, 5) + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' | '),
      row.monitor ? '· monitor ' + Object.entries(row.monitor).map(([k, t]) => k + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' ') : '',
      '·', ((performance.now() - started) / 1000).toFixed(1) + 's')
  }
  console.log('stopped at iteration', state.iteration, 'games', state.games, 'ticks', state.ticks, 'seconds', Math.round(state.seconds))
})
