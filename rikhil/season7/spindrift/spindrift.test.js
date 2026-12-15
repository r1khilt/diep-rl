import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../../season4/agents.js'
import {digest} from '../matched.js'
import {gear,actor,Vortex,create} from './index.js'
import {game,schedule} from './games.js'
import {link} from './evade.js'
import {trial} from './defense.js'
import {transfer,studies} from './validation.js'
import {z} from '../builds.js'
test('legal fixed equipment and no adaptation of own stats',()=>{
 assert.deepEqual(gear(5),Vortex.build)
 for(let speed=0;speed<=7;speed++){
  const p=gear(speed)
  assert.equal(p.stats.reduce((x,y)=>x+y),33)
  assert.equal(p.stats[4],speed)
 }
 assert.deepEqual(actor({response:true,evade:{}}).build,Vortex.build)
})
test('register disjoint held opponents and legal pilots',()=>{
 const seen=new Set(Object.values(trial.bench).map(q=>digest(actor(q))))
 for(const q of Object.values(transfer)){
  const w=actor(q)
  assert.ok(!seen.has(digest(w)))
  seen.add(digest(w))
  assert.equal(typeof createAgent(w,3000),'function')
 }
})
test('incoming slow tracks survive camera gaps',()=>{
 const v=20*z,old=[{x:100,y:30,r:10}]
 const f={gridX:0,gridY:0,entities:[{color:15,radius:10,sides:1,x:100-3*v,y:30}]}
 const [p]=link(f,old,3,v)
 assert.ok(Math.abs(p.speed-v)<1e-8)
 assert.equal(p.u,-1)
})
test('silent slow-mirror detector retains the exact Vortex action',()=>{
 const a=create({response:true,evade:{}},3000),b=createAgent(Vortex,3000)
 for(const tick of [0,2,4,5,9,10]){
  const f={alive:true,tick,gridX:0,gridY:0,healthFraction:1,entities:[]}
  assert.deepEqual(a(f),b(f))
  assert.equal(a(f),a(f))
 }
 assert.deepEqual(a.log(),[-1,0])
})
test('schedules reserve paired seats and disjoint seeds',()=>{
 const used=new Set()
 for(const spec of Object.values(studies({response:true,evade:{}}))){
  const slots=schedule(spec)
  for(let i=0;i<slots.length;i+=2){
   const q=slots[i]
   assert.ok(!used.has(q.seed)&&q.seed>=2145000000&&q.seed<2145500000)
   assert.deepEqual({...q,seat:1},slots[i+1])
   used.add(q.seed)
  }
 }
 assert.throws(()=>game({seed:2145500000,seat:0,condition:'center'},{},{}))
})
import {load} from './games.js'
import {select} from './validation.js'
import {score} from './stats.js'
test('frozen response improves fresh score over the forced fast assumption',()=>{
 const data=load('fresh')
 assert.deepEqual(data.spec.players.Spindrift,select().policy)
 const result=score(data,'AssumeFast').Spindrift.all
 assert.deepEqual(result.counts,[25,242,93])
 assert.ok(result.delta.lo>0)
})
test('off-target and regular-feed controls preserve all terminal records',()=>{
 for(const k of ['controls','cadence']){
  const {rows}=load(k)
  for(const [i,r] of rows.Spindrift.entries()){
   assert.equal(r[5],0)
   assert.deepEqual(r.slice(0,4),rows.Vortex[i].slice(0,4))
  }
 }
})
