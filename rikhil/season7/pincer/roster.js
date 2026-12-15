import {read} from '../../season6/common.js'
import {build} from '../builds.js'
export const opponents={Tidal:read('models/tidal.json'),Beacon:read('models/beacon.json'),Intercept:read('season7/intercept/local.json')}
export const pilots={Quay:read('season7/quay/balanced.json'),Formation:read('season7/formation/local.json'),
  Maple:read('models/maple.json'),Atlas:read('models/atlas.json'),Sail:read('season7/typhoon/sail.json'),
  AutoGunner:{build:build(39,[5,7,7,7,7,0,0,0]),wild:{gap:490,lead:.5,orbit:1.7,turn:32,margin:25}},
  Hunter:{build:build(19,[5,7,7,7,7,0,0,0]),wild:{gap:490,lead:.5,orbit:1.7,turn:32,margin:25}}}
export function allowed(seed,n){
  if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<1250000000||seed+n>1260000000)
    throw RangeError('Invalid Pincer start range')
}
