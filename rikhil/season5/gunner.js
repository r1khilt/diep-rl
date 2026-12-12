// A neural fight controller. During an attack it replaces two of the scripted
// fighter's choices: which way it wants to move and where it aims. The gate,
// the farming and the bullet-dodging planner stay as they are. It starts as a
// clone of the scripted fighter and is then trained by self-play.
import { createVanguard } from './vanguard.js'
import { layout, forward, workspace, choose } from '../season4/net.js'

export const inputs = 76, moves = 9, aims = 6
export const shape = hidden => layout(inputs, hidden, moves + aims, [moves, aims])
// Same eight key directions as the scripted fighter, then standing still.
const intents = [...Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos(Math.PI * i / 4)), Math.round(Math.sin(Math.PI * i / 4))]), [0, 0]]
const unit = n => Math.max(0, Math.min(1, n))
const bound = n => Math.max(-1, Math.min(1, n))

export function observe(s, out) {
  const { f, z, x, y, side, hp, enemy, rival, edge, threats, shapes, ox, oy, range, duel, sent } = s
  out.fill(0)
  out[0] = bound(ox / 20); out[1] = bound(oy / 20)
  out[2] = hp
  out[3] = f.level / 45
  out[4 + (f.tank === 14 ? 3 : f.tank === 3 ? 2 : f.tank === 1 ? 1 : 0)] = 1
  out[8] = bound(edge / 3)
  out[9] = range / 900
  const rx = enemy.x, ry = enemy.y
  out[10] = bound(rx / 800); out[11] = bound(ry / 800)
  out[12] = unit(Math.hypot(rx, ry) / 1000)
  out[13] = bound(rival.vx * z / 15); out[14] = bound(rival.vy * z / 15)
  out[15] = rival.level / 45
  out[16] = f.stats[4] / 7   // own bullet speed points
  out[17] = f.stats[1] / 7   // own reload points
  // The six most urgent bullets: those closing, by time of closest approach.
  const urgent = []
  for (const o of threats) {
    const speed2 = o.vx * o.vx + o.vy * o.vy, time = -(o.x * o.vx + o.y * o.vy) / speed2
    if (time > 0 && time < 40) urgent.push([time, o])
  }
  urgent.sort((a, b) => a[0] - b[0])
  urgent.slice(0, 6).forEach(([time, o], k) => {
    const at = 18 + 6 * k
    out[at] = 1
    out[at + 1] = bound(o.x / 400); out[at + 2] = bound(o.y / 400)
    out[at + 3] = bound(o.vx / 20); out[at + 4] = bound(o.vy / 20)
    out[at + 5] = time / 40
  })
  ;[...shapes].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).slice(0, 3).forEach((o, k) => {
    const at = 54 + 4 * k
    out[at] = 1
    out[at + 1] = o.x / 360; out[at + 2] = o.y / 360
    out[at + 3] = unit(o.radius / 60)
  })
  // Room to each arena edge, in screen pixels.
  const half = side / 2
  out[66] = unit((half - x) * z / 700); out[67] = unit((half + x) * z / 700)
  out[68] = unit((half - y) * z / 700); out[69] = unit((half + y) * z / 700)
  out[70] = sent[0][0]; out[71] = sent[0][1]
  out[72] = duel.dx; out[73] = duel.dy; out[74] = duel.aimX; out[75] = duel.aimY
}

// Aim choices: the scripted aim, straight at the rival, three amounts of
// ballistic lead, or the nearest closing bullet.
function aimAt(s, option) {
  const { f, z, enemy, rival, threats, duel } = s
  if (option === 0) return [duel.aimX, duel.aimY]
  let ax = enemy.x, ay = enemy.y
  if (option === 5) {
    let soonest = Infinity
    for (const o of threats) {
      const time = -(o.x * o.vx + o.y * o.vy) / (o.vx * o.vx + o.vy * o.vy)
      if (time > 0 && time < soonest && Math.hypot(o.x, o.y) < 320) { soonest = time; ax = o.x; ay = o.y }
    }
    if (soonest === Infinity) return [duel.aimX, duel.aimY]
  } else if (option > 1) {
    // Own bullets leave at accel + 30 and settle at accel units per tick.
    const lead = [.35, .7, 1][option - 2], accel = 20 + 3 * f.stats[4], muzzle = 95 * 1.01 ** (f.level - 1)
    const ex = enemy.x / z, ey = enemy.y / z
    let ticks = Math.hypot(ex, ey) / (accel + 10), px = ex, py = ey
    for (let i = 0; i < 4; i++) {
      px = ex + lead * rival.vx * ticks
      py = ey + lead * rival.vy * ticks
      ticks = Math.max(0, Math.hypot(px, py) - muzzle - 295 * (1 - .9 ** ticks)) / accel
    }
    ax = px * z; ay = py * z
  }
  const scale = Math.max(1, Math.abs(ax) / 960, Math.abs(ay) / 540)
  return [bound(ax / (960 * scale)), bound(ay / (540 * scale))]
}

// `random` samples and records for training. `teach` records what the scripted
// fighter did instead, for cloning. With neither it plays its most likely choice.
// The value estimate comes from a separate critic network when one is supplied,
// so that fitting values never disturbs the cloned policy.
// `probe` is for offline study of a greedy Gunner: with `record` it logs every
// decision, and with `from`/`until` it forces one move or one aim choice for
// those ticks. Replaying a duel with a forced choice shows what that choice does.
export function createGunner(weights, side, random, teach, probe) {
  // A choice is held for `every` ticks. Held longer, one exploratory choice
  // changes the fight enough to be judged. The planner still dodges every tick.
  const net = weights.gunner, every = net?.every ?? 2, L = net?.hidden && shape(net.hidden), w = L && workspace(L)
  const theta = net?.theta && Float32Array.from(net.theta), x = new Float32Array(inputs)
  const critic = net?.critic && Float32Array.from(net.critic), v = critic && workspace(L)
  const trace = (random || teach) && { obs: [], act: [], logp: [], val: [] }
  let at = -Infinity, move = 8, aim = 0
  const controller = createVanguard(weights, side, undefined, scene => {
    if (scene.f.tick - at >= every) {
      at = scene.f.tick
      observe(scene, x)
      if (teach) {
        const { dx, dy } = scene.duel
        trace.obs.push(...x)
        trace.act.push(dx || dy ? (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8 : 8)
      } else {
        const own = forward(L, theta, x, 0, w), { code, logp } = choose(L, w, random)
        const value = critic ? forward(L, critic, x, 0, v) : own
        move = code % moves; aim = Math.floor(code / moves)
        probe?.record?.push({ tick: scene.f.tick, obs: Float32Array.from(x), move, aim })
        if (probe && scene.f.tick >= probe.from && scene.f.tick < probe.until) { move = probe.move ?? move; aim = probe.aim ?? aim }
        if (random) { trace.obs.push(...x); trace.act.push(code); trace.logp.push(logp); trace.val.push(value) }
      }
    }
    return teach ? undefined : { mx: intents[move][0], my: intents[move][1], aim: aimAt(scene, aim) }
  })
  controller.trace = trace
  return controller
}
