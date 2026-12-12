// Parameterized feedback controller. Only reads one player's delivered frames.
// Columns are initial value, initial search deviation, minimum and maximum.
export const space = {
  lead: [0.75, .4, 0, 1.8], offset: [2, 4, -6, 12], horizon: [16, 7, 3, 42],
  smoothing: [.45, .2, .1, .95], accel: [0, 8, -25, 35],
  range: [305, 125, 50, 650], pressure: [1, .55, .05, 3],
  orbit: [.8, .5, -1.8, 2], period: [48, 24, 8, 150],
  center: [.65, .5, 0, 3], dodge: [2, 1.1, 0, 6], margin: [65, 22, 28, 140],
  reaction: [15, 6, 4, 32], shield: [.2, .32, 0, 1.2], pursuit: [0, .5, -1, 1]
}
export const initial = Object.fromEntries(Object.entries(space).map(([k, v]) => [k, v[0]]))
const clamp = x => Math.max(-1, Math.min(1, x))
const axis = (x, y) => Math.abs(x) > Math.abs(y) * .4142 ? Math.sign(x) : 0

export function createPlayer(params, local = false) {
  const p = { ...initial, ...params }
  let last, target, shots = [], vx = 0, vy = 0, ax = 0, ay = 0
  let previous = {}
  let anchorX = 0, anchorY = 0
  // `range` optionally overrides the fighting distance for this call.
  return (frame, range = p.range) => {
    if (!frame?.alive) return {}
    const { tick, gridX: x, gridY: y, entities } = frame
    if (tick === last?.tick) return previous
    const dt = last ? tick - last.tick : 1
    const ux = last ? (x - last.gridX) / dt : 0
    const uy = last ? (y - last.gridY) / dt : 0
    const enemy = entities.find(o => o.color === 15 && o.radius >= 27)
    if (enemy) {
      const tx = x + enemy.x, ty = y + enemy.y
      if (local && (!target || tick - target.tick > 20)) {
        anchorX = x + enemy.x / 2
        anchorY = y + enemy.y / 2
      }
      if (target && tick - target.tick <= 6) {
        const elapsed = tick - target.tick
        const w = 1 - (1 - p.smoothing) ** elapsed
        const dx = w * ((tx - target.x) / elapsed - vx)
        const dy = w * ((ty - target.y) / elapsed - vy)
        vx += dx
        vy += dy
        ax = .6 * ax + .4 * dx / elapsed
        ay = .6 * ay + .4 * dy / elapsed
      } else vx = vy = ax = ay = 0
      target = { x: tx, y: ty, tick }
    }
    const age = target ? tick - target.tick : Infinity
    const rx = age < 45 ? target.x - x + vx * Math.min(age, 8) : -x
    const ry = age < 45 ? target.y - y + vy * Math.min(age, 8) : -y
    const dist = Math.max(1, Math.hypot(rx, ry))
    const nx = rx / dist, ny = ry / dist
    const lead = Math.min(p.horizon, Math.max(0, (dist / 15 - 6) * p.lead + p.offset))
    let aimX = rx + vx * lead + ax * p.accel
    let aimY = ry + vy * lead + ay * p.accel
    const radial = enemy ? clamp((dist - range) / 140) * p.pressure : 2
    const spin = enemy ? p.orbit * (Math.floor(tick / p.period) % 2 ? -1 : 1) : 0
    let mx = radial * nx - spin * ny + p.pursuit * vx / 9
    let my = radial * ny + spin * nx + p.pursuit * vy / 9
    mx -= p.center * ((x - anchorX) / 450) ** 3
    my -= p.center * ((y - anchorY) / 450) ** 3

    // Match visible projectiles across frames and estimate closest approach.
    const next = []
    let danger = 0, evadeX = 0, evadeY = 0, guardX = 0, guardY = 0
    for (const o of entities) {
      if (o.color !== 15 || o.radius >= 22) continue
      const bx = x + o.x, by = y + o.y
      next.push({ x: bx, y: by })
      let nearest = (35 * dt) ** 2, match
      for (const old of shots) {
        const d = (old.x - bx) ** 2 + (old.y - by) ** 2
        if (d < nearest) { nearest = d; match = old }
      }
      if (!match) continue
      const dx = (bx - match.x) / dt - ux, dy = (by - match.y) / dt - uy
      const t = -(o.x * dx + o.y * dy) / (dx * dx + dy * dy + .01)
      if (t < 0 || t > p.reaction) continue
      const cx = o.x + t * dx, cy = o.y + t * dy
      const miss = Math.max(1, Math.hypot(cx, cy))
      const risk = (1 - miss / p.margin) * (1 - t / (p.reaction + 1))
      if (risk > danger) {
        danger = risk
        evadeX = -cx / miss
        evadeY = -cy / miss
        guardX = o.x
        guardY = o.y
      }
    }
    shots = next
    mx += danger * p.dodge * evadeX
    my += danger * p.dodge * evadeY
    if (danger > 0 && danger > 1 - p.shield) { aimX = guardX; aimY = guardY }
    const scale = Math.max(1, Math.abs(aimX) / 960, Math.abs(aimY) / 540)
    last = frame
    previous = { dx: axis(mx, my), dy: axis(my, mx), aimX: clamp(aimX / (960 * scale)),
      aimY: clamp(aimY / (540 * scale)), fire: age < 45 || danger > 0 }
    return previous
  }
}
