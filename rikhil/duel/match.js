import { stressProfile } from '../sim/episode.js'
import { createPlayer } from './player.js'

export function scenario(seed, stress) {
  if (!stress) return { seed }
  return { ...stressProfile(seed, 2), side: 2500, shapes: 0 }
}

export function match(make, left, right, seed, stress, limit = 300, record) {
  const sim = make(scenario(seed, stress))
  const a = createPlayer(left), b = createPlayer(right)
  let frames = sim.observe()
  let hp, ticks = 0
  while (ticks < limit) {
    const actions = [a(frames[0]), b(frames[1])]
    frames = sim.step(actions)
    ticks++
    hp = sim.audit().map(o => o.health)
    if (record) record({ ticks, actions, hp })
    if (hp[0] <= 0 || hp[1] <= 0) break
  }
  const kill = Number(hp[1] <= 0) - Number(hp[0] <= 0)
  const margin = (hp[0] - hp[1]) / 138
  return { ticks, hp, kill, margin, reward: kill * (1.25 - .25 * ticks / limit) + margin }
}
