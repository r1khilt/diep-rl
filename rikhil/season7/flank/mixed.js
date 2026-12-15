import {native} from './native.js'
import {read} from '../../season6/common.js'
import {Tidal,Tempest,Squall} from './arena.js'
const Flank=read('season7/flank/local.json')
const roster={Tidal,Tempest,Squall,Kestrel:read('models/kestrel.json'),Maple:read('models/maple.json'),
  Orbit:read('models/orbit.json'),Quay:read('season7/quay/balanced.json'),Gale:read('season7/wild/gale.json')}
const result=await native({Flank},roster,1030500000,20,1500)
console.log(JSON.stringify(result))
