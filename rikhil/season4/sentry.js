// Series 04 conditional controller. Farms like Scout, but decides whether to
// fight from what it can see. It reads only its own delayed, rounded frames and
// the public map side. No seed, rival state, score attribution or audit data.
import { createPlayer } from '../duel/player.js'
import { upgrade } from '../duel/progression.js'
import { defaults as farming } from '../season2/policy.js'

export const defaults = {
  press: .25,       // log power edge needed to start an attack
  hold: 0,          // edge needed to keep attacking once committed
  latePress: 0,     // edge needed once both tanks are near their final stats
  late: 30,         // own level from which latePress applies
  heal: .35,        // health fraction that ends an attack
  ready: .8,        // health fraction that allows the next one
  pressHealth: .55, // health needed to start an attack
  pressRange: 448,  // px. Fighting distance when attacking
  rushRange: 260,   // px. Close fighting distance, only chosen by a learned gate
  kiteRange: 900,   // px. Distance held during a fighting retreat
  guard: 700,       // px. Inside this, a retreating Sentry shoots back
  ignore: .08,      // rival hit damage, as a share of own health, that is safe to farm through
  memory: 220,      // ticks a lost rival still shapes the route
  seek: .9,         // pull toward (or away from) the rival's last position
  dodge: 2.2,       // weight of incoming bullets in the movement planner
  bulletMargin: 16  // px of extra clearance around bullets
}

// Expected fighting strength at a level under the fixed Penta Shot stat order.
// Bullet damage, penetration and reload multiply, so early levels matter most.
const order = [2,3,2,3,1,2,3,1,4,2,3,1,4,2,3,1,4,2,3,1,4,2,3,1,4,1,0,0,0,0,0,0,0]
const points = level => level <= 28 ? level - 1 : Math.floor(level / 3) + 18
export const strength = Array.from({ length: 46 }, (_, level) => {
  const s = Array(8).fill(0)
  for (const stat of order.slice(0, points(Math.max(1, level)))) s[stat]++
  return Math.log((7 + 3 * s[2]) * (2 + 1.5 * s[3]) / .914 ** s[1] * (50 + 2 * (Math.max(1, level) - 1)))
})
// Damage of one rival bullet that connects fully, before class modifiers.
const hit = level => {
  const s = Array(8).fill(0)
  for (const stat of order.slice(0, points(Math.max(1, Math.round(level))))) s[stat]++
  return (7 + 3 * s[2]) * (2 + 1.5 * s[3]) / 5
}
const strengthAt = level => {
  const l = Math.max(1, Math.min(45, level)), i = Math.floor(l)
  return strength[i] + (l - i) * (strength[Math.min(45, i + 1)] - strength[i])
}
// A rival's radius grows 1% per level, and so does every tank on screen.
export const levelFromRadius = (radius, zoom) =>
  Math.max(1, Math.min(45, 1 + Math.log(radius / (50 * zoom)) / Math.log(1.01)))

const dirs = Array.from({ length: 8 }, (_, i) => [Math.cos(Math.PI * i / 4), Math.sin(Math.PI * i / 4)])
const controls = [...dirs.map(([x, y]) => [Math.round(x), Math.round(y), x, y]), [0, 0, 0, 0]]
const horizons = [[5, 4.1, 5], [11, 6.86, 32], [19, 8.65, 94]]
const clamp = n => Math.max(-1, Math.min(1, n))
const cell = (x, y) => Math.floor(x / 900) * 100 + Math.floor(y / 900)

function invest(f, speed) {
  const a = upgrade(f)
  if (a.stat !== undefined && f.stats[0] < Math.min(speed, Math.floor((f.level - 2) / 4))) a.stat = 0
  return a
}

// `choose` optionally replaces the hand-written gate. It receives a summary of
// this player's own observations and names a skill: farm, avoid, kite, fight
// or rush. Returning nothing falls back to the rules below.
export function createSentry({ scout, combat, compact, sentry }, side = 22300, choose) {
  const small = !!compact && side <= 10000
  const scale = small ? side / 22300 : 1
  const p = { ...farming, ...scout, ...(small ? compact.scout : {}) }
  const g = { ...defaults, ...sentry, ...(small ? compact.sentry : {}) }
  const duelling = small ? { ...combat, ...compact.combat } : combat
  const attack = createPlayer({ ...duelling, range: g.pressRange }, true)
  const kite = createPlayer({ ...duelling, range: g.kiteRange }, true)
  const rush = createPlayer({ ...duelling, range: g.rushRange }, true)
  const seen = new Map()
  let hx = 0, hy = 0, next = 0, prev, action, lastGain = 0, score = 0, originX, originY
  let rival = null, mode = 'farm', healing = false, shots = []
  let hurt = 0, health = 1, rate = 0, forced = false, close = false
  const controller = f => {
    if (!f?.alive) return {}
    if (prev?.tick === f.tick) return action
    const z = .55 / Math.pow(1.01, (f.level - 1) / 2)
    const x = f.gridX / z, y = f.gridY / z
    const dt = prev ? f.tick - prev.tick : 1
    const vx = prev ? (x - prev.x) / dt : 0, vy = prev ? (y - prev.y) / dt : 0
    prev = { tick: f.tick, x, y }
    rate = .99 ** dt * rate + (f.score - score) / 100
    if (score !== f.score) { lastGain = f.tick; score = f.score }
    const dry = f.tick - lastGain > 90
    seen.set(cell(x, y), f.tick)
    const radius = Math.hypot(x, y)
    const hp = f.healthFraction
    if (hp < health) hurt = f.tick
    health = hp

    // What the frame shows of the rival and of its bullets.
    const enemy = f.entities.find(o => o.color === 15 && !o.self && o.radius >= 40 * z)
    const ed = enemy ? Math.max(1, Math.hypot(enemy.x, enemy.y)) : Infinity
    if (enemy) {
      const estimate = levelFromRadius(enemy.radius, z)
      const level = rival ? rival.level + .2 * (estimate - rival.level) : estimate
      rival = { x: x + enemy.x / z, y: y + enemy.y / z, tick: f.tick, level }
    }
    const fresh = rival && f.tick - rival.tick <= g.memory
    const edge = rival ? strengthAt(f.level) - strengthAt(rival.level) : 0
    const threats = [], current = []
    for (const o of f.entities) {
      if (o.color !== 15 || o.self || o.radius >= 40 * z) continue
      const bx = x + o.x / z, by = y + o.y / z
      current.push({ x: bx, y: by })
      let nearest = (45 * dt) ** 2, match
      for (const old of shots) {
        const d = (old.x - bx) ** 2 + (old.y - by) ** 2
        if (d < nearest) { nearest = d; match = old }
      }
      if (match) threats.push({ x: o.x, y: o.y, r: o.radius, vx: (bx - match.x) / dt * z, vy: (by - match.y) / dt * z })
    }
    shots = current

    // Engagement gate. Attack with an edge, otherwise keep away. A rival whose
    // bullets barely scratch is not worth leaving good farming for.
    if (hp < g.heal) healing = true
    else if (hp >= g.ready) healing = false
    const need = f.level >= g.late ? Math.min(g.press, g.latePress) : g.press
    const committed = mode === 'fight' || mode === 'hunt'
    const willing = !healing && (committed ? edge >= Math.min(need, g.hold) : edge >= need && hp >= g.pressHealth)
    const harmless = rival && hit(rival.level) < g.ignore * (50 + 2 * (f.level - 1)) * hp
    const skill = choose?.({ f, z, x, y, side, hp, enemy, ed, rival, fresh, edge, threats, hurt, rate, dry })
    forced = skill === 'kite'
    close = skill === 'rush'
    if (skill) mode = skill === 'farm' || !fresh ? 'farm' : skill === 'avoid' || forced ? 'avoid' : enemy ? 'fight' : 'hunt'
    else mode = !fresh ? 'farm' : willing ? (enemy ? 'fight' : 'hunt') : harmless ? 'farm' : 'avoid'

    // Rival direction in screen pixels, from sight or from memory.
    let rx = 0, ry = 0, rd = Infinity
    if (fresh) {
      rx = (rival.x - x) * z; ry = (rival.y - y) * z
      rd = Math.max(1, Math.hypot(rx, ry))
    }
    const bias = mode === 'hunt' ? g.seek : mode === 'avoid' ? -g.seek : 0

    // Choose a new heading using the age of several cells along each path.
    if (f.tick >= next || (dry && Math.hypot(x - originX, y - originY) < 80 && f.tick >= next - 5)) {
      let best = -Infinity, pick
      for (const [dx, dy] of dirs) {
        const dot = (x * dx + y * dy) / Math.max(1, radius)
        let merit = .58 * (hx * dx + hy * dy) - p.inward * dot
        if (bias) merit += bias * (rx * dx + ry * dy) / rd
        for (const step of [950, 1750, 2650]) {
          const tx = x + step * dx, ty = y + step * dy
          const age = f.tick - (seen.get(cell(tx, ty)) ?? -5000)
          merit += p.novelty * Math.min(age / 2200, 1) / 3
          if (Math.max(Math.abs(tx), Math.abs(ty)) > 10800 * scale) merit -= 1.5
          if (f.level < 18 && Math.hypot(tx, ty) < 3100 * scale) merit -= p.avoidCenter
        }
        if (merit > best) { best = merit; pick = [dx, dy] }
      }
      ;[hx, hy] = pick
      next = f.tick + 40
      originX = x; originY = y
    }

    const strike = attack(f), retreat = kite(f), charge = rush(f) // all trackers stay warm
    const duel = mode === 'avoid' ? retreat : close ? charge : strike
    const shapes = []
    let best = -Infinity, target
    for (const o of f.entities) {
      if (o.color < 7 || o.color > 11) continue
      const d = Math.max(1, Math.hypot(o.x, o.y))
      const priority = o.color === 11 ? (d < 260 ? 7 : 2) : o.color === 10 ? (o.radius > 50 ? 4 : p.rich) :
        o.color === 9 ? 1.55 : o.color === 7 ? 5 : 1
      let quality = priority / (d + 100)
      // Food on the rival's side of the screen costs a walk into its guns.
      if (enemy && mode === 'avoid' && Math.hypot(o.x - enemy.x, o.y - enemy.y) < d) quality *= .15
      if (quality > best) { best = quality; target = { ...o, d } }
      if (d < 360) shapes.push(o)
    }

    let mx = hx * p.roam, my = hy * p.roam
    let aimX = 0, aimY = 0, fire = false
    const pressed = mode === 'avoid' && enemy && (forced || ed < g.guard || threats.length > 0)
    if (mode === 'fight' || pressed) {
      // Attack, or a fighting retreat: face the rival and let the planner dodge.
      mx = duel.dx; my = duel.dy
      ;({ aimX, aimY, fire } = duel)
    } else {
      if (target) {
        const weight = clamp((target.d - p.standoff) / 120) * p.chase
        mx += weight * target.x / target.d
        my += weight * target.y / target.d
        aimX = clamp(target.x / 960)
        aimY = clamp(target.y / 540)
        fire = true
      } else if (enemy) ({ aimX, aimY, fire } = duel)
      if (mode === 'hunt') { mx += g.seek * rx / rd; my += g.seek * ry / rd }
      if (mode === 'avoid') {
        // Drop the part of the farming move that closes distance, then drift away.
        const closing = Math.max(0, (mx * rx + my * ry) / rd)
        mx -= (closing + g.seek) * rx / rd
        my -= (closing + g.seek) * ry / rd
      }
    }
    if (mode === 'farm' && f.level < 18 && radius < 3800 * scale) {
      mx += p.avoidCenter * x / Math.max(1, radius)
      my += p.avoidCenter * y / Math.max(1, radius)
    }
    // Receding-horizon control. Compare 9 movement choices at three horizons
    // against nearby shapes and tracked bullets. Momentum decays 10% per tick.
    let bestMove = -Infinity, dx = 0, dy = 0
    const thrust = z * 2.55 * 1.07 ** f.stats[0] / 1.015 ** (f.level - 1)
    const body = 50 * 1.01 ** (f.level - 1) * z
    for (const [ix, iy, u, v] of controls) {
      let value = mx * u + my * v
      for (const o of shapes) {
        const clearance = o.radius + 42 + 10 * (1 - hp)
        let risk = 0
        for (const [, coast, drive] of horizons) {
          const a = o.x - vx * z * coast - u * thrust * drive
          const b = o.y - vy * z * coast - v * thrust * drive
          const d2 = (a * a + b * b) / (clearance * clearance)
          if (d2 < 4) risk = Math.max(risk, (4 - d2) / (d2 + .35))
        }
        value -= p.safety * risk
      }
      for (const o of threats) {
        const clearance = o.r + body + g.bulletMargin
        let risk = 0
        for (const [ticks, coast, drive] of horizons) {
          const a = o.x + o.vx * ticks - vx * z * coast - u * thrust * drive
          const b = o.y + o.vy * ticks - vy * z * coast - v * thrust * drive
          const d2 = (a * a + b * b) / (clearance * clearance)
          if (d2 < 4) risk = Math.max(risk, (4 - d2) / (d2 + .35))
        }
        value -= g.dodge * risk
      }
      if (value > bestMove) { bestMove = value; dx = ix; dy = iy }
    }
    action = { dx, dy, aimX, aimY, fire, ...invest(f, Math.round(p.earlySpeed)) }
    return action
  }
  // Evaluator-side label for replays. Reading it does not change the policy.
  controller.mode = () => mode
  return controller
}
