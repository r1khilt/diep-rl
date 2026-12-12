import { createPlayer } from './player.js'

// Spend points in order, ending at [7,7,7,7,5,0,0,0] in server stat order.
const order = [2,3,2,3,1,2,3,1,4,2,3,1,4,2,3,1,4,2,3,1,4,2,3,1,4,1,0,0,0,0,0,0,0]
const path = { 0: [15, 1], 1: [30, 3], 3: [45, 14] }
export function upgrade(f) {
  const next = path[f.tank]
  const action = {}
  if (next && f.level >= next[0]) action.tank = next[1]
  if (f.points > 0) {
    const remaining = [...f.stats]
    for (const stat of order) {
      if (remaining[stat]-- <= 0) { action.stat = stat; break }
    }
  }
  return action
}

export const farmSpace = {
  triangle: [1.5,.6,.4,4], pentagon: [2,1,.3,6], crasher: [2,1,.5,6],
  distance: [150,85,0,450], avoid: [120,40,60,240], roam: [.6,.4,.05,2],
  pull: [.3,.3,-.8,1.8], chase: [.65,.4,-.2,1.6], engage: [470,170,150,900],
  flee: [.55,.2,.05,.95], novelty: [.5,.35,0,1.6]
}
const base = Object.fromEntries(Object.entries(farmSpace).map(([k,v]) => [k,v[0]]))
const axis = (x,y) => Math.abs(x) > .4142 * Math.abs(y) ? Math.sign(x) : 0
const cell = (x,y) => Math.floor(x/400) * 100 + Math.floor(y/400)

export function createPenta({ farm, combat } = {}) {
  const p = { ...base, ...farm }
  const fight = createPlayer(combat, true)
  const visited = new Map()
  let hx = 0, hy = 0, lastSearch = -100, prev, action
  return f => {
    if (!f?.alive) return {}
    if (prev === f.tick) return action
    prev = f.tick
    const { gridX:x, gridY:y, tick, entities } = f
    const enemy = entities.find(o => o.color === 15 && o.radius >= 26)
    // Combat controller uses a local center when far from map center.
    const duel = fight(f)
    const upgrades = upgrade(f)
    const key = cell(x,y)
    visited.set(key, (visited.get(key) ?? 0) + 1)
    if (tick - lastSearch >= 25) {
      let best = -Infinity
      for (let i=0; i<8; i++) {
        const a = Math.PI*i/4
        const dx = Math.cos(a), dy = Math.sin(a)
        const count = visited.get(cell(x+dx*550,y+dy*550)) ?? 0
        const score = p.novelty / Math.sqrt(count+1) + .25*(hx*dx+hy*dy)
          - p.pull*(dx*x+dy*y)/1600 + .12*Math.sin(i*13+tick*.03)
        if (score > best) { best = score; hx = dx; hy = dy }
      }
      lastSearch = tick
    }
    let mx = p.roam*hx, my = p.roam*hy
    let best = -Infinity, target, distance
    for (const o of entities) {
      if (o.color < 7 || o.color > 11) continue
      const d = Math.max(1, Math.hypot(o.x,o.y))
      const weight = o.color === 10 ? p.pentagon : o.color === 9 ? p.triangle :
        o.color === 11 ? p.crasher : o.color === 7 ? 6 : 1
      const score = weight/(d+p.distance)
      if (score > best) { target = o; best = score; distance = d }
      const safe = p.avoid + o.radius
      if (d < safe) {
        const push = 5*(1-d/safe)/d
        mx -= o.x*push
        my -= o.y*push
      }
    }
    if (target) {
      mx += p.chase * target.x/distance
      my += p.chase * target.y/distance
    }
    const engaged = enemy && (Math.hypot(enemy.x,enemy.y) < p.engage || f.tank === 14 || !target)
    if (engaged) {
      const retreat = f.healthFraction < p.flee ? 2 : 0
      const d = Math.max(1,Math.hypot(enemy.x,enemy.y))
      mx = duel.dx - retreat * enemy.x/d
      my = duel.dy - retreat * enemy.y/d
      action = { ...duel, dx: axis(mx,my), dy: axis(my,mx), ...upgrades }
    } else {
      action = { dx: axis(mx,my), dy: axis(my,mx), fire: !!target,
        aimX: Math.max(-1,Math.min(1,(target?.x ?? 0)/960)),
        aimY: Math.max(-1,Math.min(1,(target?.y ?? 0)/540)), ...upgrades }
    }
    return action
  }
}
