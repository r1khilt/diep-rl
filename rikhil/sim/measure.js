import { createEpisode } from './episode.js'

// Isolate one maneuver at a time. The origin is the last delivered camera
// position before the first input, with distance measured in body radii.
const maneuvers = {
  coast: ms => ms < 1000 ? { dx: 1 } : {},
  turn: ms => ms < 1000 ? { dx: 1 } : { dy: 1 },
  recoil: ms => ({ aimX: 1, fire: ms < 1000 })
}

export function measure(name, options = {}) {
  if (!Object.hasOwn(maneuvers, name)) throw Error('Expected coast, turn or recoil')
  const sim = createEpisode({ seed: 2, ...options, players: 1, shapes: 0, side: 22300 })
  while (!sim.observe()[0]) sim.step([{}])
  const [origin] = sim.audit()
  const samples = [{ ms: 0, x: 0, y: 0 }]
  for (let ms = 0; ms < 2000; ms += sim.tickMs) {
    sim.step([maneuvers[name](ms)])
    const [point] = sim.audit()
    if (Math.max(Math.abs(point.x), Math.abs(point.y)) >= sim.profile.side / 2 - origin.radius)
      throw Error('Near arena boundary. Pick another seed for an unobstructed probe.')
    samples.push({
      ms: ms + sim.tickMs,
      x: (point.deliveredX - origin.deliveredX) / origin.radius,
      y: (point.deliveredY - origin.deliveredY) / origin.radius
    })
  }
  return { name, units: 'body-radii', profile: sim.profile, samples }
}

// Never fit a time shift here. Input delay is part of the measured error.
export function compare(simulated, reference) {
  if (reference.name !== simulated.name || reference.units !== simulated.units ||
      !Array.isArray(reference.samples) || reference.samples.length < 2)
    throw Error('Incompatible reference trace')
  const samples = simulated.samples
  let index = 1, last = -1, squared = 0, peak = 0, end = 0
  for (const { ms, x, y } of reference.samples) {
    if (![ms, x, y].every(Number.isFinite) || ms < 0 || ms <= last || ms > samples.at(-1).ms)
      throw Error('Expected strictly increasing, finite samples within probe duration')
    last = ms
    while (samples[index].ms < ms) index++
    const a = samples[index - 1], b = samples[index]
    const t = (ms - a.ms) / (b.ms - a.ms)
    end = Math.hypot(a.x + t * (b.x - a.x) - x, a.y + t * (b.y - a.y) - y)
    squared += end ** 2
    peak = Math.max(peak, end)
  }
  return { units: simulated.units, count: reference.samples.length,
    throughMs: last, rms: Math.sqrt(squared / reference.samples.length), peak, end }
}
