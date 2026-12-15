import {train} from './games.js'
import {read} from '../../season6/common.js'
import {build} from '../builds.js'
import {digest} from '../matched.js'
import assert from 'node:assert/strict'
const dual=read('models/dual5.json')
function slow(v,h,turn,lead,range){
 return {build:build(42,[0,7,7,7,v,12-v-h,h,0]),ballast:{pilot:dual.ballast.pilot,turn,lead,range},trim:dual.trim}
}
export const learning={Vortex:train.Vortex,Rapid5:train.Rapid5,Breakwater:read('season7/breakwater/local.json'),
 Heavy:slow(2,5,.55,.4,205),Shell:slow(0,5,-.35,.25,155)}
export const unseen={Haven2:train.Haven2,Arc:read('models/arc.json'),Dual5:dual,
 Polar:read('models/polar.json'),Anchor3:slow(3,4,-.65,.45,240),Fortress:slow(1,5,1.1,.35,125),Slide4:slow(4,3,.35,.6,305)}
const all=[...Object.values(learning),...Object.values(unseen)]
assert.equal(new Set(all.map(x=>digest(x))).size,all.length)
