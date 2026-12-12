// Job handlers that run inside a pooled worker. One active match per worker.
// Everything recorded here is evaluator-side. Policies only see their frames.
import { createHash } from 'node:crypto'
import { progressionWorker } from '../sim/episode.js'
import { rng } from '../sim/engine.js'
import { createAgent } from './agents.js'
import { createApprentice, inputs } from './commander.js'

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

const kinds = { play, selfplay, demonstrate }
export const handle = job => kinds[job.kind](job)
