// One place that turns saved weights into a controller. A controller only ever
// receives its own delivered frame and the public map side.
import { createScout } from '../season2/policy.js'
import { createPenta } from '../duel/progression.js'
import { createSentry } from './sentry.js'
import { createCommander } from './commander.js'

// `random` is only passed while training, to sample and record a Commander.
export function createAgent(weights, side, random) {
  if (weights.commander) return createCommander(weights, side, random)
  if (weights.sentry) return createSentry(weights, side)
  return weights.scout ? createScout(weights, side) : createPenta(weights)
}
