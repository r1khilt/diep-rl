// Series 05 controller. Sentry's idea, rebuilt for search: every number that
// shapes a decision is a parameter, combat settings can differ per tank class,
// and bullets are dodged with a tick-by-tick model of the tank's own motion.
// It reads only its own delayed, rounded frames and the public map side.
import { createPlayer } from '../duel/player.js'
import { upgrade } from '../duel/progression.js'
import { defaults as farming } from '../season2/policy.js'

export const defaults = {
  press: .25,       // log power edge needed to start an attack
  hold: 0,          // edge needed to keep attacking once committed
  latePress: 0,     // edge needed from level `late` on
  late: 30,
  pressLow: 0,      // extra edge needed at level 1, fading to none at `lowLevel`
  lowLevel: 12,
  heal: .35,        // health fraction that ends an attack
  ready: .8,        // health fraction that allows the next one
  pressHealth: .55, // health needed to start an attack
  pressRange: 448,  // px. Fighting distance at no edge
  rangeEdge: 0,     // px closer per unit of edge, down to rushRange
  rushRange: 260,
  kiteRange: 900,   // px. Distance held during a fighting retreat
  guard: 700,       // px. Inside this, a retreating tank shoots back
  stand: 0,         // px. A rival this close is fought, not fled, if the edge allows
  standEdge: 0,
  ignore: .08,      // rival hit damage, as a share of own health, that is safe to farm through
  memory: 220,      // ticks a lost rival still shapes the route
  seek: .9,         // pull toward (or away from) the rival's last position
  dodge: 2.2,       // weight of predicted bullet contact in the movement choice
  bulletMargin: 16, // px of extra clearance around bullets
  fade: 1,          // per-tick discount on bullets that are further in the future
  tri: 1.55, crashNear: 7, crashFar: 2, richGain: 0 // target priorities
}

// Expected stats at a level under the fixed Penta Shot order.
const order = [2,3,2,3,1,2,3,1,4,2,3,1,4,2,3,1,4,2,3,1,4,2,3,1,4,1,0,0,0,0,0,0,0]
const points = level => level <= 28 ? level - 1 : Math.floor(level / 3) + 18
const table = Array.from({ length: 46 }, (_, level) => {
  const s = Array(8).fill(0), l = Math.max(1, level)
  for (const stat of order.slice(0, points(l))) s[stat]++
  const hit = (7 + 3 * s[2]) * (2 + 1.5 * s[3]) / 5
  return { power: Math.log(5 * hit / .914 ** s[1] * (50 + 2 * (l - 1))), hit, cruise: 20 + 3 * s[4] }
})
const at = (level, key) => {
  const l = Math.max(1, Math.min(45, level)), i = Math.floor(l)
  return table[i][key] + (l - i) * (table[Math.min(45, i + 1)][key] - table[i][key])
}
const levelFromRadius = (radius, zoom) => Math.max(1, Math.min(45, 1 + Math.log(radius / (50 * zoom)) / Math.log(1.01)))

const dirs = Array.from({ length: 8 }, (_, i) => [Math.cos(Math.PI * i / 4), Math.sin(Math.PI * i / 4)])
const controls = [...dirs.map(([x, y]) => [Math.round(x), Math.round(y), x, y]), [0, 0, 0, 0]]
const H = 20
const clamp = n => Math.max(-1, Math.min(1, n))
const cell = (x, y) => Math.floor(x / 900) * 100 + Math.floor(y / 900)
const tier = tank => tank === 14 ? 3 : tank === 3 ? 2 : tank === 1 ? 1 : 0

function invest(f, speed) {
  const a = upgrade(f)
  if (a.stat !== undefined && f.stats[0] < Math.min(speed, Math.floor((f.level - 2) / 4))) a.stat = 0
  return a
}

// `choose` optionally replaces the gate, as in Sentry: farm, avoid, kite, fight or rush.
// `pilot` optionally steers an attack: it sees the same scene the scripted
// fighter uses and returns a movement intent and an aim. Dodging still applies.
export function createVanguard({ scout, combat, compact, vanguard, vanguardLarge, farm, farmLarge, tiers = [] }, side = 22300, choose, pilot) {
  const small = !!compact && side <= 10000
  const scale = small ? side / 22300 : 1
  // `farm` adjusts farming on maps up to 10,000 wide, `farmLarge` on larger ones.
  const p = { ...farming, ...scout, ...(small ? { ...compact.scout, ...farm } : farmLarge) }
  // `vanguardLarge` overrides single settings on maps wider than 10,000.
  const g = { ...defaults, ...vanguard, ...(small ? {} : vanguardLarge) }
  const base = small ? { ...combat, ...compact.combat } : combat
  const fighters = [0, 1, 2, 3].map(i => createPlayer({ ...base, ...tiers[i] }, true))
  const seen = new Map()
  let hx = 0, hy = 0, next = 0, prev, action, lastGain = 0, score = 0, originX, originY
  let rival = null, mode = 'farm', healing = false, shots = []
  let hurt = 0, health = 1, rate = 0
  // Own response model. A command first moves the tank two ticks later, plus
  // whatever the connection adds, which is estimated from the tank's own motion.
  const sent = Array(8).fill([0, 0]), match = [0, 0, 0, 0, 0, 0]
  let ox = 0, oy = 0, extra = 0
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
    const thrust = z * 2.55 * 1.07 ** f.stats[0] / 1.015 ** (f.level - 1)
    // Which past command explains the acceleration just observed? With no
    // added delay it is the one sent three calls ago, sent[2].
    const ax = vx * z - .9 * ox, ay = vy * z - .9 * oy
    if (dt === 1) for (let k = 0; k < 6; k++) match[k] = .97 * match[k] + (ax * sent[k + 1][0] + ay * sent[k + 1][1]) / thrust
    extra = Math.max(0, match.indexOf(Math.max(...match)) - 1)
    ox = vx * z; oy = vy * z

    // What the frame shows of the rival and of its bullets.
    const enemy = f.entities.find(o => o.color === 15 && !o.self && o.radius >= 40 * z)
    const ed = enemy ? Math.max(1, Math.hypot(enemy.x, enemy.y)) : Infinity
    if (enemy) {
      const estimate = levelFromRadius(enemy.radius, z), ex = x + enemy.x / z, ey = y + enemy.y / z
      const gap = rival ? f.tick - rival.tick : Infinity, tracked = gap > 0 && gap <= 6
      rival = { x: ex, y: ey, tick: f.tick, level: rival ? rival.level + .2 * (estimate - rival.level) : estimate,
        vx: tracked ? .5 * rival.vx + .5 * (ex - rival.x) / gap : 0, vy: tracked ? .5 * rival.vy + .5 * (ey - rival.y) / gap : 0 }
    }
    const fresh = rival && f.tick - rival.tick <= g.memory
    const edge = rival ? at(f.level, 'power') - at(rival.level, 'power') : 0
    const cruise = rival ? z * at(rival.level, 'cruise') : Infinity
    const threats = [], current = []
    for (const o of f.entities) {
      if (o.color !== 15 || o.self || o.radius >= 40 * z) continue
      const bx = x + o.x / z, by = y + o.y / z
      current.push({ x: bx, y: by })
      let nearest = (45 * dt) ** 2, found
      for (const old of shots) {
        const d = (old.x - bx) ** 2 + (old.y - by) ** 2
        if (d < nearest) { nearest = d; found = old }
      }
      if (!found) continue
      const sx = (bx - found.x) / dt * z, sy = (by - found.y) / dt * z, speed = Math.hypot(sx, sy)
      if (speed > 0) threats.push({ x: o.x, y: o.y, r: o.radius, vx: sx, vy: sy, ux: sx / speed, uy: sy / speed, speed, cruise: Math.min(speed, cruise) })
    }
    shots = current

    // Engagement gate.
    if (hp < g.heal) healing = true
    else if (hp >= g.ready) healing = false
    const low = g.pressLow * Math.max(0, 1 - (f.level - 1) / Math.max(1, g.lowLevel - 1))
    const need = (f.level >= g.late ? Math.min(g.press, g.latePress) : g.press) + low
    const committed = mode === 'fight' || mode === 'hunt'
    const willing = !healing && (committed ? edge >= Math.min(need, g.hold + low) : edge >= need && hp >= g.pressHealth)
    const cornered = enemy && ed < g.stand * z / .55 && edge >= g.standEdge && !healing
    const harmless = rival && at(rival.level, 'hit') < g.ignore * (50 + 2 * (f.level - 1)) * hp
    const skill = choose?.({ f, z, x, y, side, hp, enemy, ed, rival, fresh, edge, threats, hurt, rate, dry })
    const forced = skill === 'kite'
    if (skill) mode = skill === 'farm' || !fresh ? 'farm' : skill === 'avoid' || forced ? 'avoid' : enemy ? 'fight' : 'hunt'
    else mode = !fresh ? 'farm' : willing || cornered ? (enemy ? 'fight' : 'hunt') : harmless ? 'farm' : 'avoid'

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

    const range = mode === 'avoid' ? g.kiteRange : skill === 'rush' ? g.rushRange :
      Math.max(g.rushRange, g.pressRange - g.rangeEdge * Math.max(0, edge))
    const duel = fighters[tier(f.tank)](f, range)
    const shapes = []
    let best = -Infinity, target
    const rich = p.rich + g.richGain * (f.level - 1) / 44
    for (const o of f.entities) {
      if (o.color < 7 || o.color > 11) continue
      const d = Math.max(1, Math.hypot(o.x, o.y))
      const priority = o.color === 11 ? (d < 260 ? g.crashNear : g.crashFar) : o.color === 10 ? (o.radius > 50 ? 4 : rich) :
        o.color === 9 ? g.tri : o.color === 7 ? 5 : 1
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
      const lead = mode === 'fight' && pilot?.({ f, z, x, y, side, hp, enemy, ed, rival, edge, threats, shapes, ox, oy, thrust, range, duel, sent })
      if (lead) { mx = lead.mx; my = lead.my; [aimX, aimY] = lead.aim }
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

    // Model-predictive movement. For each of 9 commands, step the tank forward
    // tick by tick: commands already sent still act for `wait` ticks, then the
    // new one. Bullets slow toward their cruise speed. What the frame shows is
    // `stale` ticks old when the connection adds delay.
    const body = 50 * 1.01 ** (f.level - 1) * z
    const wait = 2 + extra, stale = extra / 2
    let bestMove = -Infinity, dx = 0, dy = 0
    for (const [ix, iy, u, v] of controls) {
      let value = mx * u + my * v, px = 0, py = 0, sx = ox, sy = oy
      const risks = threats.map(() => 0), bumps = shapes.map(() => 0)
      let glide = 0, decay = 1, weight = 1
      for (let n = 1; n <= H; n++) {
        const [cx, cy] = n <= wait ? sent[wait - n] : [u, v]
        sx = .9 * sx + thrust * cx; sy = .9 * sy + thrust * cy
        px += sx; py += sy
        decay *= .9; glide = 9 * (1 - decay); weight *= g.fade
        for (let i = 0; i < threats.length; i++) {
          const o = threats[i], m = n + stale
          const travel = o.cruise * m + (o.speed - o.cruise) * 9 * (1 - .9 ** m)
          const a = o.x + o.ux * travel - px, b = o.y + o.uy * travel - py
          const clearance = o.r + body + g.bulletMargin
          const d2 = (a * a + b * b) / (clearance * clearance)
          if (d2 < 4) risks[i] = Math.max(risks[i], weight * (4 - d2) / (d2 + .35))
        }
        if (n === 5 || n === 11 || n === 19) for (let i = 0; i < shapes.length; i++) {
          const o = shapes[i], clearance = o.radius + 42 + 10 * (1 - hp)
          const a = o.x - px, b = o.y - py
          const d2 = (a * a + b * b) / (clearance * clearance)
          if (d2 < 4) bumps[i] = Math.max(bumps[i], (4 - d2) / (d2 + .35))
        }
      }
      for (const r of risks) value -= g.dodge * r
      for (const r of bumps) value -= p.safety * r
      if (value > bestMove) { bestMove = value; dx = ix; dy = iy }
    }
    sent.pop()
    sent.unshift(dx || dy ? [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)] : [0, 0])
    action = { dx, dy, aimX, aimY, fire, ...invest(f, Math.round(p.earlySpeed)) }
    return action
  }
  // Evaluator-side labels for replays. Reading them does not change the policy.
  controller.mode = () => mode
  controller.delay = () => extra
  return controller
}
