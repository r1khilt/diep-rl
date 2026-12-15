// Only the initial training game determines this distribution. The response
// learner has no dependency on the verification games or any benchmark.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {train} from '../metagame/fit.js'
import {pool} from '../metagame/recipe.js'
import {allocate} from '../overtime/build.js'
import {lineup as juno} from '../juno/recipe.js'
import {lineup as fast} from '../parhelion/recipe.js'

const fit=read('season7/metagame/pilot-policy.json')
assert.deepEqual(fit,train('pilot'))
export const prior=digest(fit)
export const weights=Object.fromEntries(fit.ids.flatMap((k,i)=>{
  const w=fit.strategies.Nash[i]
  assert.equal(digest(pool[k]),fit.policies[k])
  return w>1e-9?[[k,w]]:[]
}))
export const target=Object.fromEntries(Object.keys(weights).map(id=>[id,pool[id]]))
export const profiles=['arena','near','burst']
assert.ok(Math.abs(Object.values(weights).reduce((a,b)=>a+b)-1)<1e-9)
const {Five,Parhelion}=pool
const {JunoLinear:Slow}=juno
const {Minus,Fast}=fast
export const pilots={Slow,Two:allocate(Slow,5,3,2),Four:allocate(Slow,4,2,4),
  Five,Parhelion,Minus,Fast,Solid:allocate(Parhelion,3,2,0)}

export function expectation(rows,fn){
  const totals=Object.fromEntries(Object.keys(weights).map(id=>[id,[0,0]]))
  for(const r of rows){
    assert.ok(Object.hasOwn(totals,r.enemy))
    const o=totals[r.enemy],value=fn(r)
    assert.ok(Number.isFinite(value))
    o[0]+=value
    o[1]++
  }
  return Object.entries(totals).reduce((v,[id,[sum,n]])=>{
    assert.ok(n>0)
    return v+weights[id]*sum/n
  },0)
}
