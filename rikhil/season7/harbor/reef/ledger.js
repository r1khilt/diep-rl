// Count each simulation once. Panels include breakdowns by class, delivery
// and seat which all refer back to the corresponding pair of totals.
import assert from 'node:assert/strict'
import {read} from '../../../season6/common.js'

export function ledger(load=k=>read('season7/harbor/reef/'+k+'.json')){
  const result={}
  function add(label,rows,n){
    const entries=Object.values(rows)
    assert.ok(entries.length>1)
    assert.ok(!Object.hasOwn(result,label))
    let jobs=0,ticks=0
    for(const q of entries){
      assert.equal(q.games,n)
      assert.equal(q.w+q.l+q.d,n)
      assert.ok([q.w,q.l,q.d,q.ticks].every(x=>Number.isSafeInteger(x)&&x>=0))
      assert.ok(q.ticks>=n&&q.ticks<=1500*n)
      assert.equal(q.points,(q.w+.5*q.d)/n)
      jobs+=n
      ticks+=q.ticks
    }
    result[label]={jobs,ticks}
  }
  const screen=load('screen')
  assert.deepEqual(Object.keys(screen.pilots),Object.keys(screen.first))
  add('screen',screen.first,72)
  const train=load('train'),early=load('early')
  for(const [group,n] of [['burst',96],['half',144],['uneven',144]])add(group,train.stages[group],n)
  for(const group of ['sparse','lag'])add('early-'+group,early.stages[group],120)
  assert.deepEqual(load('model'),{routes:train.routes,early:early.early})
  assert.deepEqual(load('burst-model'),{routes:{burst:train.routes.burst}})
  for(const [label,n] of Object.entries({verify:1344,stress:192,off:60,'burst-check':600,'burst-shift':480})){
    const {all,seat0,seat1}=load(label)
    const {Variable,Reef,grid,delta}=all
    add(label,{Variable,Reef},n)
    assert.equal(delta.starts,n/2)
    assert.ok(Math.abs(delta.mean-(Reef.points-Variable.points))<1e-10)
    for(const [i,stat] of ['l','d','w'].entries()){
      assert.equal(Variable[stat],grid[i].reduce((s,n)=>s+n,0))
      assert.equal(Reef[stat],grid.reduce((s,row)=>s+row[i],0))
    }
    for(const arm of ['Variable','Reef'])for(const stat of ['w','d','l','games','ticks'])
      assert.equal(all[arm][stat],seat0[arm][stat]+seat1[arm][stat])
  }
  const total=Object.values(result).reduce((s,q)=>({jobs:s.jobs+q.jobs,ticks:s.ticks+q.ticks}),{jobs:0,ticks:0})
  return {result,total}
}
if(import.meta.main)console.log(ledger())
