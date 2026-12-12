import { createPenta } from './progression.js'

export function rollout(make, options, policies, limit = 1500, stopAtPenta = false) {
  const sim = make({ ...options, players: policies.length })
  const agents = policies.map(createPenta)
  const cells = policies.map(() => new Set())
  const milestones = policies.map(() => ({}))
  let frames = sim.observe(), ticks = 0
  while (ticks < limit) {
    frames = sim.step(agents.map((agent,i) => agent(frames[i])))
    ticks++
    frames.forEach((f,i) => {
      if (!f) return
      cells[i].add(Math.floor(f.gridX/400) * 100 + Math.floor(f.gridY/400))
      milestones[i][f.tank] ??= ticks
    })
    if (frames.some(f => f && (!f.alive || (stopAtPenta && f.tank === 14)))) break
  }
  const players = frames.map((f,i) => ({
    level:f.level, score:f.score, tank:f.tank, alive:f.alive, hp:f.healthFraction,
    cells:cells[i].size, milestones:milestones[i], stats:f.stats
  }))
  return { ticks, players }
}
