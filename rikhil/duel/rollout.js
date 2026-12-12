import { createScout } from '../season2/policy.js'
import { createPenta } from './progression.js'

export function rollout(make, options, policies, limit = 1500, stopAtPenta = false, stride = 0, auditFarm = false) {
  const sim = make({ ...options, players: policies.length })
  const finish = auditFarm && sim.watchFarm()
  let result, farming
  try {
    result = run(sim, policies, limit, stopAtPenta, stride)
  } finally {
    if (finish) farming = finish()
  }
  return farming ? { ...result, farming } : result
}

function run(sim, policies, limit, stopAtPenta, stride) {
  const agents = policies.map(p=>p.scout ? createScout(p,sim.profile.side) : createPenta(p))
  const cells = policies.map(() => new Set())
  const milestones = policies.map(() => ({}))
  const path = []
  let frames = sim.observe(), ticks = 0
  while (ticks < limit) {
    frames = sim.step(agents.map((agent,i) => agent(frames[i])))
    ticks++
    frames.forEach((f,i) => {
      if (!f) return
      cells[i].add(Math.floor(f.gridX/400) * 100 + Math.floor(f.gridY/400))
      milestones[i][f.tank] ??= ticks
    })
    const terminal = frames.some(f => f && (!f.alive || (stopAtPenta && f.tank === 14)))
    if (stride && (ticks===1 || ticks%stride===0 || ticks===limit || terminal)) {
      path.push([ticks,...sim.audit().map(p=>[Math.round(p.x),Math.round(p.y),p.level,Math.round(p.score),Math.round(p.health)])])
    }
    if (terminal) break
  }
  const players = frames.map((f,i) => ({
    level:f.level, score:f.score, tank:f.tank, alive:f.alive, hp:f.healthFraction,
    cells:cells[i].size, milestones:milestones[i], stats:f.stats
  }))
  return { ticks, players, ...(stride ? { path } : {}) }
}
