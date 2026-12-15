import {read} from '../../season6/common.js'
import {build} from '../builds.js'
export const bench={Intercept:read('season7/intercept/local.json'),Northstar:read('models/northstar.json')}
export const controls={Maple:read('models/maple.json'),Atlas:read('models/atlas.json'),Flock:read('season7/flock/local.json')}
export function allowed(seed,n){
  if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<1290000000||seed+n>1300000000)
    throw RangeError('Invalid Corral starts')
}
export const player=(corral={},stats=[5,7,7,7,7,0,0,0])=>({build:build(12,stats),corral})
