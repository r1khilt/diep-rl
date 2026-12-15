import {trainingLines} from '../../sundial/pressure.js'
import {Dual5,pair} from '../../gyre/paired.js'
import {Rapid5,equip} from '../../sundial/speed.js'
import {Sundial} from '../../sundial/recipe.js'
import {Variable} from '../../sirocco/extension.js'
import {digest} from '../../matched.js'
import {conditions} from '../../gyre/recipe.js'
import {read} from '../../../season6/common.js'
import assert from 'node:assert/strict'
export const roster=trainingLines()
const ids=Object.keys(roster)
export const family=w=>w.build.tank===52?'Factory':w.build.tank===42?'Mirror':'Hard'
export const group=k=>family(roster[k])
const train=new Set([1,2,3,6,9,19,20,22,23,25,27,37])
export const subset=flag=>Object.fromEntries(ids.filter((key,i)=>train.has(i+1)===flag).map(k=>[k,roster[k]]))
export const development=subset(true),held=subset(false)
const lead=w=>({...w,ballast:{...w.ballast,lead:.28}})
const dual=pair()
export const players={
 Rapid5,Dual5,Rapid4:equip(Variable,4),Dual4:equip(dual,4),
 Rapid3:equip(Variable,3),Dual3:equip(dual,3),Armor:lead(equip(Sundial,3)),DualLead:lead(equip(dual,3))
}
assert.equal(digest(players.Armor),'b6e61a9d8fdd4a3253803ce7fd058d07678f8b9da0f78a5c62634131c0bc1876')
export const half=conditions.half
export const path=k=>'season7/estuary/low/'+k+'.json'
export const load=k=>read(path(k))
export const hashes=x=>Object.fromEntries(Object.entries(x).map(([k,w])=>[k,digest(w)]))
export const screen={actors:players,bench:development,seed:2143000000,modes:[...half,'center','burst'],n:1}
export function transfer(winner){
 const actors={Rapid5,Dual5,Armor:players.Armor,[winner]:players[winner]}
 return {
  main:{actors,bench:held,seed:2143100000,modes:half,n:3},
  shift:{actors,bench:held,seed:2143200000,modes:['open','physics','loss','uneven'],n:2}
 }
}
