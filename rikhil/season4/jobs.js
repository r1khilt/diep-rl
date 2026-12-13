// Job handlers that run inside a pooled worker. One active match per worker.
// Everything recorded here is evaluator-side. Policies only see their frames.
import { createHash } from 'node:crypto'
import { progressionWorker } from '../sim/episode.js'
import { rng } from '../sim/engine.js'
import { createAgent } from './agents.js'
import { createApprentice, inputs } from './commander.js'
import { createGunner, moves, aims } from '../season5/gunner.js'
import { createCaptain } from '../season5/captain.js'
import { accumulate, workspace } from './net.js'

const make = progressionWorker()
// A visible rival tank. Its bullets share the colour but are under half the size.
const rival = f => f?.entities.find(o => o.color === 15 && !o.self && o.radius >= 40 * zoom(f.level))
export const zoom = level => .55 / Math.pow(1.01, (level - 1) / 2)
const digest = sim => createHash('sha256')
  .update(JSON.stringify([sim.observe(), sim.audit(), sim.telemetry()])).digest('hex')

// Plays one 1v1. `shadow` controllers watch their seat's frames from tick zero
// and take over that seat at `pivot`, so both branches share an identical past.
export function play({ options, policies, limit, stride = 0, pivot = 0, shadow = [], checkDigest }) {
  const sim = make({ ...options, players: 2 })
  const farm = sim.watchFarm(), harm = sim.watchDamage()
  let farming, damage, out
  try {
    const side = sim.profile.side
    let agents = policies.map(p => createAgent(p, side))
    const waiting = shadow.map(p => p && createAgent(p, side))
    const milestones = [{}, {}], levels = [{}, {}], seen = [null, null]
    const trace = []
    let frames = sim.observe(), ticks = 0, contact = null, mark = null
    const sample = () => {
      const a = sim.audit()
      trace.push([ticks, ...a.flatMap((p, i) => [Math.round(p.x), Math.round(p.y),
        Math.round(p.health), p.level, Math.round(p.score), rival(frames[i]) ? 1 : 0])])
    }
    if (stride) sample()
    while (ticks < limit) {
      if (ticks === pivot && pivot) {
        mark = digest(sim)
        if (checkDigest && checkDigest !== mark) throw Error('Prefix diverged at ' + pivot)
        agents = agents.map((a, i) => waiting[i] ?? a)
      }
      const actions = agents.map((agent, i) => agent(frames[i]))
      if (ticks < pivot) waiting.forEach((agent, i) => agent?.(frames[i]))
      frames = sim.step(actions)
      ticks++
      frames.forEach((f, i) => {
        if (!f) return
        milestones[i][f.tank] ??= ticks
        for (const level of [15, 30, 45]) if (f.level >= level) levels[i][level] ??= ticks
        if (seen[i] === null && rival(f)) seen[i] = ticks
      })
      if (!contact && (seen[0] !== null || seen[1] !== null)) {
        const [a, b] = sim.audit()
        contact = { tick: ticks, first: seen[0] !== null ? 0 : 1, distance: Math.round(Math.hypot(a.x - b.x, a.y - b.y)),
          level: [a.level, b.level], health: frames.map(f => f?.healthFraction ?? 1) }
      }
      const terminal = frames.some(f => f && !f.alive)
      if (stride && (ticks % stride === 0 || terminal || ticks === limit)) sample()
      if (terminal) break
    }
    const players = frames.map((f, i) => ({
      level: f.level, score: f.score, tank: f.tank, alive: f.alive, hp: f.healthFraction,
      milestones: milestones[i], levels: levels[i], stats: f.stats, seen: seen[i]
    }))
    out = { ticks, simulated: ticks, players, contact, ...(mark ? { digest: mark } : {}), ...(stride ? { trace } : {}) }
  } finally {
    farming = farm()
    damage = harm()
  }
  return { ...out, farming, damage }
}

// One training game. Seats flagged `learn` sample their skills and return the
// trajectory. Rewards come from the evaluator, never from the policy's inputs:
// +1 win, -1 loss, a small charge for a draw, and a bounded bonus for XP lead.
export function selfplay({ options, seats, limit, shaping = .3, drawn = -.1 }) {
  const sim = make({ ...options, players: 2 })
  const side = sim.profile.side
  const agents = seats.map(({ weights, learn, sample }) => createAgent(weights, side, sample === undefined ? undefined : rng(sample)))
  const lead = i => { const a = sim.audit(); return shaping * Math.tanh((a[i].score - a[1 - i].score) / 1500) }
  const rewards = seats.map(() => []), at = [0, 0]
  let frames = sim.observe(), ticks = 0
  while (ticks < limit) {
    const actions = agents.map((agent, i) => {
      const before = agent.trace?.act.length
      const action = agent(frames[i])
      if (agent.trace && agent.trace.act.length > before) {
        const now = lead(i)
        if (before) rewards[i].push(now - at[i])
        at[i] = now
      }
      return action
    })
    frames = sim.step(actions)
    ticks++
    if (frames.some(f => f && !f.alive)) break
  }
  const alive = frames.map(f => !!f?.alive)
  const result = Number(alive[0]) - Number(alive[1])
  const audit = sim.audit()
  return { ticks, simulated: ticks, result, level: audit.map(p => p.level),
    learners: agents.map((agent, i) => {
      if (!seats[i].learn || !agent.trace?.act.length) return null
      rewards[i].push(result ? (i ? -result : result) : drawn)
      return { obs: Float32Array.from(agent.trace.obs), act: Uint8Array.from(agent.trace.act),
        logp: Float32Array.from(agent.trace.logp), rew: Float32Array.from(rewards[i]) }
    }) }
}

// Rule-based Sentry plays one seat and its decisions become cloning data.
export function demonstrate({ options, teacher, opponent, seat, limit }) {
  const sim = make({ ...options, players: 2 })
  const side = sim.profile.side
  const student = createApprentice(teacher, side), other = createAgent(opponent, side)
  const agents = seat ? [other, student] : [student, other]
  let frames = sim.observe(), ticks = 0
  while (ticks < limit) {
    frames = sim.step(agents.map((agent, i) => agent(frames[i])))
    ticks++
    if (frames.some(f => f && !f.alive)) break
  }
  const { obs, act } = student.trace
  return { ticks, simulated: ticks, obs: Float32Array.from(obs.slice(0, act.length * inputs)), act: Uint8Array.from(act) }
}

// One lab duel for Gunner. Learner seats get a dense reward: the share of the
// rival's health they removed minus the share of their own they lost, plus one
// for a knockout and minus one for dying. `teach` seats record the scripted fighter.
export function spar({ options, seats, limit }) {
  const sim = make({ ...options, players: 2 })
  const side = sim.profile.side
  const agents = seats.map(({ weights, sample, teach }) => teach ? createGunner(weights, side, undefined, true) :
    createAgent(weights, side, sample === undefined ? undefined : rng(sample)))
  const rewards = [[], []], pending = [0, 0], dealt = [0, 0]
  let health = sim.audit().map(p => p.health), frames = sim.observe(), ticks = 0
  while (ticks < limit) {
    const actions = agents.map((agent, i) => {
      const before = agent.trace?.act.length ?? 0
      const action = agent(frames[i])
      if (agent.trace && agent.trace.act.length > before) {
        if (before) rewards[i].push(pending[i])
        pending[i] = 0
      }
      return action
    })
    frames = sim.step(actions)
    ticks++
    const now = sim.audit()
    for (const i of [0, 1]) {
      const lost = Math.max(0, health[i] - now[i].health) / (50 + 2 * (now[i].level - 1))
      pending[i] -= lost; pending[1 - i] += lost; dealt[1 - i] += lost
      health[i] = now[i].health
    }
    if (frames.some(f => f && !f.alive)) break
  }
  const result = Number(!!frames[0]?.alive) - Number(!!frames[1]?.alive)
  return { ticks, simulated: ticks, result, dealt,
    learners: agents.map((agent, i) => {
      const t = agent.trace
      if (!(seats[i].learn || seats[i].teach) || !t?.act.length) return null
      rewards[i].push(pending[i] + (i ? -result : result))
      return { obs: Float32Array.from(t.obs), act: Uint8Array.from(t.act), logp: Float32Array.from(t.logp),
        val: Float32Array.from(t.val), rew: Float32Array.from(rewards[i]) }
    }) }
}

// One full training game for Captain. Rewards as in selfplay: +1 win, -1 loss,
// a small charge for a draw and a bounded bonus for XP lead. `teach` seats
// record what Vanguard's own rules decided.
export function league({ options, seats, limit, shaping = .3, drawn = -.1 }) {
  const sim = make({ ...options, players: 2 })
  const side = sim.profile.side
  const agents = seats.map(({ weights, sample, teach }) => teach ? createCaptain(weights, side, undefined, true) :
    createAgent(weights, side, sample === undefined ? undefined : rng(sample)))
  const lead = i => { const a = sim.audit(); return shaping * Math.tanh((a[i].score - a[1 - i].score) / 1500) }
  const rewards = [[], []], at = [0, 0]
  let frames = sim.observe(), ticks = 0
  while (ticks < limit) {
    const actions = agents.map((agent, i) => {
      const before = agent.trace?.obs.length ?? 0
      const action = agent(frames[i])
      if (agent.trace && agent.trace.obs.length > before) {
        const now = lead(i)
        if (before) rewards[i].push(now - at[i])
        at[i] = now
      }
      return action
    })
    frames = sim.step(actions)
    ticks++
    if (frames.some(f => f && !f.alive)) break
  }
  const result = Number(!!frames[0]?.alive) - Number(!!frames[1]?.alive)
  return { ticks, simulated: ticks, result,
    learners: agents.map((agent, i) => {
      const t = agent.trace
      if (!(seats[i].learn || seats[i].teach) || !t?.act.length) return null
      rewards[i].push(result ? (i ? -result : result) : drawn)
      return { obs: Float32Array.from(t.obs), act: Uint8Array.from(t.act), logp: Float32Array.from(t.logp),
        val: Float32Array.from(t.val), rew: Float32Array.from(rewards[i]) }
    }) }
}

// Paired rollouts for Gunner. Plays one lab duel greedily, then for a few of
// its decisions replays the duel from the start with a single choice changed
// for `hold` ticks and measures the next `window` ticks. The simulator is
// deterministic, so every difference in outcome comes from that one choice.
// The score is the share of the rival's health removed minus the share of own
// health lost, plus or minus one for a knockout inside the window.
export function branch({ options, learner, opponent, seat, limit, points, alts, hold = 6, window = 90, pick }) {
  let simulated = 0
  const run = (probe, until) => {
    const sim = make({ ...options, players: 2 }), side = sim.profile.side
    const mine = createGunner(learner, side, undefined, false, probe), other = createAgent(opponent, side)
    const agents = seat ? [other, mine] : [mine, other], gain = []
    let health = sim.audit().map(p => p.health), frames = sim.observe(), total = 0
    while (gain.length < until) {
      frames = sim.step(agents.map((agent, i) => agent(frames[i])))
      const now = sim.audit()
      for (const i of [0, 1]) {
        const lost = Math.max(0, health[i] - now[i].health) / (50 + 2 * (now[i].level - 1))
        total += i === seat ? -lost : lost
        health[i] = now[i].health
      }
      const over = frames.some(f => f && !f.alive)
      if (over) total += Number(!!frames[seat]?.alive) - Number(!!frames[1 - seat]?.alive)
      gain.push(total)
      if (over) break
    }
    simulated += gain.length
    return gain
  }
  const probe = { record: [] }, basis = run(probe, limit), random = rng(pick)
  // Gain from the decision at frame `tick` over the window, in a run's own log.
  const worth = (gain, tick) => gain[Math.min(gain.length, tick + window) - 1] - (tick ? gain[tick - 1] : 0)
  // Prefer moments where damage was about to be dealt or taken. Most other
  // moments score zero whatever is chosen and teach nothing. Keep one at random.
  const eligible = probe.record.filter(d => d.tick + 20 < basis.length), states = []
  const active = eligible.filter(d => worth(basis, d.tick) !== 0), quiet = eligible.filter(d => worth(basis, d.tick) === 0)
  for (let k = 0; k < points; k++) {
    const from = k && active.length ? active : quiet.length ? quiet : active
    if (!from.length) break
    const d = from.splice(Math.floor(random() * from.length), 1)[0]
    const move = Array(moves).fill(NaN), aim = Array(aims).fill(NaN)
    move[d.move] = aim[d.aim] = worth(basis, d.tick)
    const others = [...move.map((_, m) => ['move', m]), ...aim.map((_, a) => ['aim', a])].filter(([head, option]) => d[head] !== option)
    for (let j = 0; j < alts && others.length; j++) {
      const [head, option] = others.splice(Math.floor(random() * others.length), 1)[0]
      const gain = run({ from: d.tick, until: d.tick + hold, [head]: option }, d.tick + window)
      ;(head === 'move' ? move : aim)[option] = worth(gain, d.tick)
    }
    states.push({ obs: d.obs, move, aim, chosen: [d.move, d.aim] })
  }
  return { ticks: basis.length, simulated, states }
}

// PPO gradients for one shard of a minibatch. The batch and the weights live in
// shared memory, so nothing is copied to the worker. Actor and critic are two
// separate networks: the actor gets only the policy loss, the critic only the
// value loss.
export function grad({ L, c, shared, from, to }) {
  const theta = new Float32Array(shared.theta), critic = new Float32Array(shared.critic), obs = new Float32Array(shared.obs), act = new Uint8Array(shared.act)
  const logp = new Float32Array(shared.logp), adv = new Float32Array(shared.adv), ret = new Float32Array(shared.ret)
  const order = new Uint32Array(shared.order), sum = new Float64Array(L.size), judged = new Float64Array(L.size), w = workspace(L)
  const stats = { policy: 0, value: 0, entropy: 0, kl: 0, clipped: 0 }
  const policy = { ...c, value: 0 }, value = { ...c, actor: 0 }
  for (let q = from; q < to; q++) {
    const s = order[q], at = s * L.inputs
    const r = accumulate(L, theta, sum, obs, at, act[s], logp[s], adv[s], ret[s], policy, w)
    stats.value += accumulate(L, critic, judged, obs, at, act[s], logp[s], adv[s], ret[s], value, w).value
    for (const key of ['policy', 'entropy', 'kl', 'clipped']) stats[key] += r[key]
  }
  return { sum, judged, stats }
}

// One player alone on a map. Measures farming without a rival.
export function solo({ options, weights, limit, untilPenta }) {
  const sim = make({ ...options, players: 1 })
  const agent = createAgent(weights, sim.profile.side), reached = {}
  let [frame] = sim.observe(), ticks = 0
  while (ticks < limit) {
    ;[frame] = sim.step([agent(frame)])
    ticks++
    for (const level of [15, 30, 45]) if (frame && frame.level >= level) reached[level] ??= ticks
    if (frame && (!frame.alive || (untilPenta && frame.tank === 14))) break
  }
  return { ticks, simulated: ticks, score: frame.score, level: frame.level, alive: frame.alive, penta: frame.tank === 14, reached }
}

import { duel as endgame } from '../season6/duel.js'
const kinds = { endgame, play, selfplay, demonstrate, spar, league, branch, grad, solo }
export const handle = job => kinds[job.kind](job)
