// PPO with league self-play for the Commander. Each iteration plays a batch of
// 1v1 games against itself, frozen past snapshots and the fixed players, then
// updates the network. Resumable. Training seeds start at 1,000,000 and are
// never reused for selection, comparison or verification.
// It starts from the cloned rule gate (season4/imitate.js) and first fits the
// value head alone, so early noisy advantages cannot wreck the cloned policy.
// node season4/train.js [iterations=200] [--fresh]   ·   touch runs/s4/rl/STOP to finish early
import { writeFileSync, renameSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { withPool } from './pool.js'
import { rng } from '../sim/engine.js'
import { layout, forward, workspace, optimizer, update } from './net.js'
import { inputs, skills } from './commander.js'
import { here, load, fixed, net, world, commander } from './league.js'

const iterations = Number(process.argv[2] ?? 200), fresh = process.argv.includes('--fresh')
const c = { ...net, games: 120, gamma: .997, lambda: .95, clip: .2, entropy: .01, value: .5, warmup: 4,
  rate: 3e-4, epochs: 4, minibatch: 2048, maxNorm: .5, snapshot: 10, monitor: 10, pool: 24 }
const L = layout(inputs, c.hidden, skills.length), w = workspace(L)

mkdirSync(here('runs/s4/rl/'), { recursive: true })
const file = here('runs/s4/rl/state.json'), stop = here('runs/s4/rl/STOP')
if (existsSync(stop)) rmSync(stop)
let state
if (!fresh && existsSync(file)) {
  state = load('runs/s4/rl/state.json')
  for (const key of ['theta']) state[key] = Float32Array.from(state[key])
  state.adam.m = Float64Array.from(state.adam.m); state.adam.v = Float64Array.from(state.adam.v)
} else if (!fresh && existsSync(here('models/commander-training.json'))) {
  // No local state, but a tracked checkpoint (season4/backup.js). The optimiser restarts.
  const saved = load('models/commander-training.json')
  state = { ...saved, theta: Float32Array.from(saved.theta), adam: optimizer(L),
    history: existsSync(here('dashboard/commander.json')) ? load('dashboard/commander.json').history.filter(r => r.iteration <= saved.iteration) : [] }
} else state = { iteration: 0, games: 0, ticks: 0, seconds: 0, adam: optimizer(L),
  theta: Float32Array.from(load('runs/s4/rl/clone.json').commander.theta), pool: [], rating: {}, history: [] }
const random = rng(90210 + state.iteration)
const save = () => {
  const write = (target, value) => {
    writeFileSync(new URL(target.href + '.tmp'), JSON.stringify(value))
    renameSync(new URL(target.href + '.tmp'), target)
  }
  write(file, { ...state, theta: [...state.theta], adam: { m: [...state.adam.m], v: [...state.adam.v], t: state.adam.t } })
  write(here('dashboard/commander.json'), { config: c, inputs, skills, opponents: Object.keys(fixed),
    iteration: state.iteration, games: state.games, ticks: state.ticks, seconds: state.seconds,
    snapshots: state.pool.map(p => p.iteration), history: state.history })
}

// Prioritised fictitious self-play: meet the opponents that still win more often.
const rated = id => state.rating[id] ?? .5
function pick(ids) {
  const weights = ids.map(id => (1 - rated(id)) ** 2 + .05)
  let v = random() * weights.reduce((a, b) => a + b, 0)
  for (const [i, weight] of weights.entries()) if ((v -= weight) <= 0) return ids[i]
  return ids.at(-1)
}
await withPool(async play => {
  for (let n = 0; n < iterations && !existsSync(stop); n++) {
    const started = performance.now(), theta = Float32Array.from(state.theta)
    const jobs = [], meta = []
    for (let g = 0; g < c.games; g++) {
      const { options, limit } = world(random), kind = random()
      options.seed = 1_000_000 + state.games + g
      const me = { weights: commander(theta), learn: true, sample: Math.floor(random() * 2 ** 31) }
      let other, id
      if (kind < .3 || (kind < .55 && !state.pool.length)) {
        id = 'self'
        other = { weights: commander(theta), learn: true, sample: Math.floor(random() * 2 ** 31) }
      } else if (kind < .55) {
        id = pick(state.pool.map(p => 'snapshot ' + p.iteration))
        other = { weights: commander(state.pool.find(p => 'snapshot ' + p.iteration === id).theta), sample: Math.floor(random() * 2 ** 31) }
      } else {
        id = pick(Object.keys(fixed))
        other = { weights: fixed[id] }
      }
      const seat = random() < .5 ? 0 : 1
      jobs.push({ kind: 'selfplay', options, limit, seats: seat ? [other, me] : [me, other] })
      meta.push({ id, seat })
    }
    const games = await play(jobs)

    // Returns and advantages with generalised advantage estimation.
    const total = games.reduce((s, g) => s + g.learners.reduce((t, l) => t + (l ? l.act.length : 0), 0), 0)
    const batch = { obs: new Float32Array(total * inputs), act: new Uint8Array(total), logp: new Float32Array(total),
      adv: new Float32Array(total), ret: new Float32Array(total) }
    const tally = {}, used = Array(skills.length).fill(0)
    let at = 0, returns = 0, episodes = 0
    games.forEach((game, i) => {
      const { id, seat } = meta[i]
      const outcome = seat ? -game.result : game.result
      const t = tally[id] ??= { win: 0, loss: 0, draw: 0 }
      t[outcome > 0 ? 'win' : outcome < 0 ? 'loss' : 'draw']++
      if (id !== 'self') state.rating[id] = .9 * rated(id) + .1 * (outcome + 1) / 2
      for (const learner of game.learners) {
        if (!learner) continue
        const steps = learner.act.length, values = new Float64Array(steps + 1)
        for (let s = 0; s < steps; s++) values[s] = forward(L, theta, learner.obs, s * inputs, w)
        let advantage = 0
        for (let s = steps - 1; s >= 0; s--) {
          advantage = learner.rew[s] + c.gamma * values[s + 1] - values[s] + c.gamma * c.lambda * advantage
          batch.adv[at + s] = advantage
          batch.ret[at + s] = advantage + values[s]
          used[learner.act[s]]++
        }
        batch.obs.set(learner.obs, at * inputs)
        batch.act.set(learner.act, at)
        batch.logp.set(learner.logp, at)
        returns += learner.rew.reduce((a, b) => a + b, 0)
        episodes++
        at += steps
      }
    })
    let mean = 0, spread = 0
    for (let i = 0; i < total; i++) mean += batch.adv[i] / total
    for (let i = 0; i < total; i++) spread += (batch.adv[i] - mean) ** 2 / total
    for (let i = 0; i < total; i++) batch.adv[i] = (batch.adv[i] - mean) / (Math.sqrt(spread) + 1e-8)
    const loss = update(L, state.theta, state.adam, batch, { ...c, actor: state.iteration < c.warmup ? 0 : 1 }, random)

    state.iteration++
    state.games += games.length
    const ticks = games.reduce((s, g) => s + g.ticks, 0)
    state.ticks += ticks
    if (state.iteration % c.snapshot === 0) {
      state.pool.push({ iteration: state.iteration, theta: [...state.theta] })
      if (state.pool.length > c.pool) state.pool.splice(1 + Math.floor(random() * (state.pool.length - 2)), 1)
    }
    const row = { iteration: state.iteration, games: state.games, ticks: state.ticks, samples: total,
      reward: returns / episodes, tally, skills: used.map(n => n / total), entropy: loss.entropy, kl: loss.kl,
      clipped: loss.clipped, valueLoss: loss.value }
    if (state.iteration % c.monitor === 0) {
      // Greedy play on fixed training seeds. A progress signal, not an evaluation.
      const checks = ['Relay', 'Sentry'].flatMap(name => Array.from({ length: 16 }, (_, k) => ({
        name, seat: k % 2, job: { kind: 'play', options: { seed: 91601 + (k >> 1), side: 7000, shapes: 100 }, limit: 4500,
          policies: k % 2 ? [fixed[name], commander(state.theta)] : [commander(state.theta), fixed[name]] } })))
      const results = await play(checks.map(x => x.job))
      row.monitor = {}
      results.forEach((g, i) => {
        const mine = g.players[checks[i].seat], theirs = g.players[1 - checks[i].seat]
        const m = row.monitor[checks[i].name] ??= { win: 0, loss: 0, draw: 0 }
        m[mine.alive === theirs.alive ? 'draw' : mine.alive ? 'win' : 'loss']++
      })
      state.ticks += results.reduce((s, g) => s + g.ticks, 0)
    }
    state.seconds += (performance.now() - started) / 1000
    row.seconds = state.seconds
    state.history.push(row)
    save()
    const line = Object.entries(tally).map(([id, t]) => id.replace('snapshot ', 's') + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' | ')
    console.log(state.iteration, 'reward', row.reward.toFixed(3), 'H', loss.entropy.toFixed(2), 'kl', loss.kl.toFixed(4),
      'skills', row.skills.map(v => v.toFixed(2)).join(' '), '·', line, row.monitor ? '· monitor ' + JSON.stringify(row.monitor) : '',
      '·', Math.round(ticks / ((performance.now() - started) / 1000)), 'ticks/s')
  }
})
console.log('stopped at iteration', state.iteration, 'games', state.games, 'ticks', state.ticks, 'seconds', Math.round(state.seconds))
