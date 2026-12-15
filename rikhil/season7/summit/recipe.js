// Factorial test of Skimmer defense and latency correction. The same
// four immutable policies and common starts are used throughout a panel.
import {read,save} from '../../season6/common.js'
import {Kestrel,modes} from '../nettle/recipe.js'
import {opening} from '../wild/field.js'
import {opponents} from '../league.js'
import assert from 'node:assert/strict'
const Sweep=read('season7/wild/guard/sweep.json')
const Sync={...Kestrel,transfer:{...Kestrel.transfer,latency:read('season7/transfer/latency/local.json')}}
export const Summit={...Sync,guard:Sweep.guard}
assert.deepEqual({...Sweep,transfer:Sync.transfer},Summit)
assert.deepEqual(Kestrel,read('models/kestrel.json'))
export const players={Kestrel,Sync,Sweep,Summit}
const {Sparrow,Forge}=read('season7/recipes/elite.json').bench
const field={Gale:read('season7/wild/gale.json'),Drift:opening(54,0),Rapid:opening(54,2),
  Citadel:read('season7/citadel/local.json'),Forge,Snare:read('season7/exploiters/snare.json'),
  Sparrow,Cross:read('season7/vtrace/cross.json'),Kestrel,
  Rocketeer:opponents.Rocketeer,Maple:read('models/maple.json'),Orbit:read('models/orbit.json')}
export const dev={players,bench:field,modes,detail:true}
const {clean,view,fixed,combined}=read('season7/transfer/stress-panel.json').profiles
export const timing={seed:959500000,count:24,limit:1500,conditions:['standard','danny'],
  profiles:{clean,view,fixed,combined},players,bench:field}
if(import.meta.main){
  save('models/summit.json',Summit)
  save('runs/s7/summit-in.json',dev)
  save('runs/s7/transfer7-summit-in.json',timing)
}
