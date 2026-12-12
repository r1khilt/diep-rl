// Shared pieces of Commander training: the skill set, the fixed opponents and
// the distribution of training worlds.
import { readFileSync } from 'node:fs'

export const here = name => new URL('../' + name, import.meta.url)
export const load = name => JSON.parse(readFileSync(here(name)))
const relay = load('dashboard/relay.json')
// Commander and rule-based Sentry share Relay's farming and combat weights.
export const skillset = { ...relay, sentry: {} }
export const fixed = {
  Relay: relay, Legacy: load('dashboard/penta.json'), Opening: load('dashboard/candidate.json'),
  Sentry: skillset, Brawler: { ...relay, sentry: { press: -9, hold: -9, latePress: -9 } }
}
export const net = { hidden: 64, every: 10 }
export const commander = theta => ({ ...skillset, commander: { ...net, theta } })

// Mostly the compact arena, with some larger maps, lag and +-5% physics.
export function world(random) {
  const size = random()
  const options = size < .93 ? { side: 7000, shapes: 100 } : size < .99 ? { side: 12000, shapes: 290 } : { side: 22300, shapes: 1000 }
  if (random() < .3) Object.assign(options, { inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
  if (random() < .3) for (const key of ['movementScale', 'reloadScale', 'projectileSpeedScale', 'damageScale']) options[key] = .95 + .1 * random()
  return { options, limit: options.side === 7000 ? 4500 : options.side === 12000 ? 9000 : 24000 }
}
