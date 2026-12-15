import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {panels,additions} from './independent.js'

const result=id=>read('season7/school/'+id+'.json')
export function merge(id,first,second){
  assert.ok(Object.hasOwn(additions,id))
  const extra=additions[id],left=panels[id],right=panels[extra]
  const {players:a,...base}=left,{players:b,...other}=right
  assert.deepEqual(base,other)
  const one=first??result(id),two=second??result(extra)
  check(left,one)
  check(right,two)
  const spec={...base,players:{...a,...b}}
  assert.deepEqual(Object.keys(spec.players),['Kitehawk','Pursuit','School'])
  assert.equal(new Set(Object.values(spec.players).map(digest)).size,3)
  const usage={jobs:one.usage.jobs+two.usage.jobs,ticks:one.usage.ticks+two.usage.ticks}
  const packet={hash:digest(spec),done:true,usage,records:{...one.records,...two.records}}
  const games=check(spec,packet)
  return {spec,packet,games}
}
if(import.meta.main)for(const id of process.argv.slice(2)){
  const {spec,games,packet}=merge(id)
  console.log(id,packet.usage)
  for(const [current,base] of [['Pursuit','Kitehawk'],['School','Kitehawk'],['School','Pursuit']]){
    const {after:a,base:b,delta:d}=table(games[current],games[base],spec.seed,false)
    console.log(current,base,a.w,a.l,a.d,...[a.mean,b.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
  }
}
