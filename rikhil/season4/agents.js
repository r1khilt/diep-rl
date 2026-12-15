import { createPilot } from '../season7/pilot.js'
import { createTempo } from '../season6/tempo.js'
// One place that turns saved weights into a controller. A controller only ever
// receives its own delivered frame and the public map side.
import { createScout } from '../season2/policy.js'
import { createPenta } from '../duel/progression.js'
import { createSentry } from './sentry.js'
import { createCommander } from './commander.js'
import { createVanguard } from '../season5/vanguard.js'
import { createGunner } from '../season5/gunner.js'
import { createCaptain } from '../season5/captain.js'

// `random` is only passed while training, to sample and record a Commander.
export function createAgent(weights, side, random) {
  if (weights.pilot) return createPilot(weights, side)
  if (weights.tempo) return createTempo(weights, side)
  if (weights.captain) return createCaptain(weights, side, random)
  if (weights.gunner) return createGunner(weights, side, random)
  if (weights.vanguard) return createVanguard(weights, side)
  if (weights.commander) return createCommander(weights, side, random)
  if (weights.sentry) return createSentry(weights, side)
  return weights.scout ? createScout(weights, side) : createPenta(weights)
}
