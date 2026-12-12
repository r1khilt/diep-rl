// A learned gate on top of Sentry's skills. Every few ticks a small network
// reads a summary of this player's own frames and names the skill to use.
// The summary holds nothing the player could not see or remember itself.
import { createSentry } from './sentry.js'
import { layout, forward, workspace } from './net.js'

export const skills = ['farm', 'avoid', 'kite', 'fight', 'rush']
export const inputs = 30
const unit = n => Math.max(0, Math.min(1, n))
const worth = o => o.color === 10 ? (o.radius > 50 ? 600 : 130) : o.color === 9 ? 25 : o.color === 11 ? 15 : 10

export function features(view, last, out) {
  const { f, z, x, y, side, hp, enemy, ed, rival, fresh, edge, threats, hurt, rate, dry } = view
  out.fill(0)
  out[0] = f.level / 45
  out[1] = hp
  out[2] = unit((f.tick - hurt) / 750) // the regeneration boost starts at 750 quiet ticks
  out[3] = f.tank >= 1 ? 1 : 0
  out[4] = f.tank >= 3 ? 1 : 0
  out[5] = f.tank === 14 ? 1 : 0
  out[6] = enemy ? 1 : 0
  out[7] = fresh ? 1 : 0
  out[8] = enemy ? Math.min(2, ed / 960) : fresh ? Math.min(2, Math.hypot(rival.x - x, rival.y - y) * z / 960) : 2
  out[9] = rival ? rival.level / 45 : 0
  out[10] = rival ? Math.max(-1, Math.min(1, edge / 3)) : 0
  out[11] = rival ? unit((f.tick - rival.tick) / 500) : 1
  let near = 500, closing = 0
  for (const o of threats) {
    near = Math.min(near, Math.hypot(o.x, o.y))
    if (o.x * o.vx + o.y * o.vy < 0) closing++
  }
  out[12] = unit(threats.length / 8)
  out[13] = near / 500
  out[14] = unit(closing / 8)
  let count = 0, nearest = 960, value = 0
  for (const o of f.entities) {
    if (o.color < 7 || o.color > 11) continue
    count++
    value += worth(o)
    nearest = Math.min(nearest, Math.hypot(o.x, o.y))
  }
  out[15] = unit(count / 20)
  out[16] = nearest / 960
  out[17] = unit(value / 600)
  out[18] = Math.max(-1, Math.min(1, 2 * x / side))
  out[19] = Math.max(-1, Math.min(1, 2 * y / side))
  out[20] = unit(f.tick / 4500)
  out[21] = unit(f.tick / 24000)
  out[22] = unit(rate / 5)
  out[23] = dry ? 1 : 0
  out[24] = side <= 10000 ? 1 : 0
  out[25 + last] = 1
}

// Sentry's own rules, recorded as (summary, skill) pairs for behaviour cloning.
export function createApprentice(weights, side) {
  const x = new Float32Array(inputs), trace = { obs: [], act: [] }
  let at = -Infinity, last = 0, pending = false
  const teacher = createSentry(weights, side, view => {
    if (view.f.tick - at >= 10) {
      at = view.f.tick
      features(view, last, x)
      trace.obs.push(...x)
      pending = true
    }
  })
  const controller = frame => {
    const action = teacher(frame)
    if (pending) {
      pending = false
      last = { farm: 0, avoid: 1, fight: 3, hunt: 3 }[teacher.mode()]
      trace.act.push(last)
    }
    return action
  }
  controller.trace = trace
  return controller
}

// `random` switches on sampling and trajectory recording for training.
// Without it the Commander is deterministic: the most likely skill each time.
export function createCommander(weights, side, random) {
  const { hidden, every } = weights.commander
  const theta = Float32Array.from(weights.commander.theta)
  const L = layout(inputs, hidden, skills.length), w = workspace(L)
  const x = new Float32Array(inputs)
  const trace = random && { obs: [], act: [], logp: [] }
  let at = -Infinity, skill = 0
  const controller = createSentry(weights, side, view => {
    if (view.f.tick - at < every) return skills[skill]
    at = view.f.tick
    features(view, skill, x)
    forward(L, theta, x, 0, w)
    if (random) {
      let pick = random(), a = 0
      while (a < skills.length - 1 && (pick -= w.pi[a]) > 0) a++
      skill = a
      trace.obs.push(...x)
      trace.act.push(a)
      trace.logp.push(Math.log(w.pi[a]))
    } else skill = w.pi.indexOf(Math.max(...w.pi))
    return skills[skill]
  })
  controller.trace = trace
  controller.skill = () => skills[skill]
  return controller
}
