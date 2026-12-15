import assert from 'node:assert/strict'
import {trainingLines} from '../sundial/pressure.js'
import {Rapid5,Stout,Swift,Six} from '../sundial/speed.js'
import {Sundial} from '../sundial/recipe.js'
import {Haven2} from '../sirocco/recipe.js'
import {School,Kitehawk} from '../school/independent.js'
import {allocation,player} from '../ballast/recipe.js'
import {digest} from '../matched.js'
import {read} from '../../season6/common.js'
export const bank=Object.values(trainingLines())
const lines=indices=>Object.fromEntries(indices.map(i=>['Line'+i,bank[i-1]]))
export const references={Haven2,Rapid5,Sundial,School}
export const initial={...references,Stout,Swift,Six,...lines([19,20,21,22,23,25,27])}
export const dev=['center','physics','half','sampled','burst','clean']
export const hold=['arena','open','short','jitter','near','far','loss','uneven']
export const threats={...lines([1,2,3,4,5,7,8,9,24,26,40]),Kitehawk}
export const fresh={...lines([10,11,12,13,14,15,16,17,18,39,43,47]),Osprey:read('season7/osprey/local.json')}
export const prototypes={
 Armor:{...player(allocation(3),{lead:.28},Sundial),trim:Stout.trim},
 Mobile:{...player(allocation(5,1),{lead:.15},Sundial),trim:Stout.trim},
 SwiftStep:player(allocation(6,1),{lead:.18,close:.35,range:170},Sundial),
 Anchor:player(allocation(4),{lead:.4,close:.2,range:240},Haven2),
 Rapid4:{...player(allocation(4),{},Stout.ballast.pilot),trim:{...Stout.trim,warm:32}},
 Shield:{...School,build:{tank:52,stats:[2,7,7,7,6,0,4,0]}},
 Pursue:{...School,build:{tank:52,stats:[4,7,7,7,5,0,3,0]}}
}
export const hashes=group=>Object.fromEntries(Object.entries(group).map(([k,w])=>[k,digest(w)]))
const actors=Object.values({...initial,...prototypes,...threats,...fresh})
assert.equal(new Set(actors.map(w=>digest(w))).size,actors.length)
