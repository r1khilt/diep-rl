import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {compile} from '../season7/cascade/network.js'
import {createPrismShift,target,fit,score} from '../season7/prismshift/index.js'
const example=(a,b,c)=>({first:{x:Array(22).fill(.2)},branches:[a,b,c].map(balance=>({balance,result:0}))})
test('PrismShift is invariant to shared damage offsets and handles ties',()=>{
 assert.deepEqual(target(example(70,140,0).branches),target(example(0,70,-70).branches))
 assert.deepEqual(target(example(1,1,1).branches),[0,0])
})
test('PrismShift learns the improving branch even with singular observations',()=>{
 const rows=Array(12).fill(example(0,-70,70))
 const members=[fit(rows,91),fit(rows,92)]
 assert.deepEqual(score(rows,{members,margin:0,penalty:.25}),{picks:[0,0,12],delta:1})
 assert.deepEqual(members[0],fit(rows,91))
})
test('PrismShift frozen selector and visible frame factory',()=>{
 const weights=read('season7/prismshift/local.json')
 const decide=compile(weights.cascade.model)
 assert.throws(()=>decide([NaN]))
 const x=Array(22).fill(0)
 assert.deepEqual(decide(x),decide(x))
 const act=createPrismShift(weights,3000,()=>({fire:false}))
 assert.deepEqual(act({alive:false}),{fire:false})
})

import {arms,policy,schedule} from '../season7/prismshift/race.js'
test('Tactical race has disjoint balanced schedules',()=>{
 const starts=schedule(1454000000,512)
 assert.equal(new Set(starts.map(s=>s.seed)).size,512)
 const cells=Object.groupBy(starts,s=>s.enemy+'/'+s.condition)
 assert.equal(Object.keys(cells).length,16)
 for(const cell of Object.values(cells))assert.equal(cell.length,32)
 assert.throws(()=>schedule(1460000000,16))
 assert.throws(()=>schedule(1450000000,15))
})
test('All tactical arms preserve the frozen aim model and stat allocation',()=>{
 const frozen=read('season7/orbitals/local.json')
 assert.deepEqual(policy(arms.Keep),frozen)
 for(const p of Object.values(arms)){
   const w=policy(p)
   assert.deepEqual({...w,breakwater:frozen.breakwater},frozen)
   assert.equal(w.breakwater.future,0)
 }
})
