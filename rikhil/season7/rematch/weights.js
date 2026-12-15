// Public camera actors only. No external source or model is bundled.
import {read} from '../../season6/common.js'
export const entrants={
  Squall:read('models/squall.json'),Tidal:read('models/tidal.json'),
  Direct:read('season7/flank/direct.json'),SafeStill:read('season7/breakwater/safe-still.json'),
  Quay:read('season7/quay/balanced.json')
}
export const controls={Cross:read('season7/vtrace/cross.json'),Maple:read('models/maple.json'),
  Orbit:read('models/orbit.json'),Gale:read('season7/wild/gale.json')}
