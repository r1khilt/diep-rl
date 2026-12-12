// A learned gate on top of Vanguard's skills: the Series 04 Commander idea,
// redone. Every `every` ticks a network reads the same 30-number summary of
// this player's own frames and names a skill. It has a separate critic, so
// fitting values cannot blur a freshly cloned policy.
import { createVanguard } from './vanguard.js'
import { features, inputs, skills } from '../season4/commander.js'
import { layout, forward, workspace, choose } from '../season4/net.js'

export const shape = hidden => layout(inputs, hidden, skills.length)
const taught = { farm: 0, avoid: 1, fight: 3, hunt: 3 }

// `random` samples and records for training. `teach` lets Vanguard's own rules
// decide and records them for cloning. With neither it plays its likeliest skill.
export function createCaptain(weights, side, random, teach) {
  const net = weights.captain ?? { every: 15 }, L = net.hidden && shape(net.hidden), w = L && workspace(L)
  const theta = net.theta && Float32Array.from(net.theta), critic = net.critic && Float32Array.from(net.critic), v = critic && workspace(L)
  const x = new Float32Array(inputs), trace = (random || teach) && { obs: [], act: [], logp: [], val: [] }
  let at = -Infinity, skill = 0, pending = false
  const gate = createVanguard(weights, side, view => {
    if (view.f.tick - at >= net.every) {
      at = view.f.tick
      features(view, skill, x)
      if (teach) { trace.obs.push(...x); pending = true }
      else {
        const own = forward(L, theta, x, 0, w), { code, logp } = choose(L, w, random)
        skill = code
        if (random) { trace.obs.push(...x); trace.act.push(code); trace.logp.push(logp); trace.val.push(critic ? forward(L, critic, x, 0, v) : own) }
      }
    }
    return teach ? undefined : skills[skill]
  })
  const controller = frame => {
    const action = gate(frame)
    if (pending) { pending = false; skill = taught[gate.mode()]; trace.act.push(skill) }
    return action
  }
  controller.trace = trace
  controller.mode = gate.mode
  controller.skill = () => skills[skill]
  return controller
}
