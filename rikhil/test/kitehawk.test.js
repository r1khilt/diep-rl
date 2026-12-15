import test from 'node:test'
import assert from 'node:assert/strict'
import {createKitehawk} from '../season7/kitehawk/index.js'
import {run} from '../season7/kitehawk/games.js'
import {make,spread,gate} from '../season7/kitehawk/open.js'
import {players} from '../season7/kitehawk/probe.js'
import {child} from '../season7/kitehawk/run.js'
import {vary,rank} from '../season7/kitehawk/evolve.js'
import {fit} from '../season7/kitehawk/fit.js'
import {choose} from '../season7/kitehawk/context.js'
import {rng} from '../sim/engine.js'

test('Kitehawk planners reproduce a paired start with camera inputs',()=>{
 const {seed,rows,limit}=child('kitehawk/probe')
 for(const actor of ['Loose','Hatch'])for(const seat of [0,1]){
   const g=run({seed,condition:'standard',actor,seat,enemy:'Equinox'},players,spread,limit)
   assert.deepEqual([g.result,g.ticks,...g.hp],rows[actor][seat])
 }
 assert.throws(()=>run({seed:1680000000,seat:0,condition:'standard'},players,spread,limit),/Invalid/)
})

test('Kitehawk evolution preserves the legal build lock and reconstructs results',()=>{
 const r=rng(1670100002)
 let w=players.Screen
 for(let i=0;i<200;i++){
   w=vary(w,players.Hatch,r,.25,true)
   assert.deepEqual(w.build,gate.build)
   createKitehawk(w,3000)
 }
 for(const q of child('kitehawk/evolve').rounds)assert.deepEqual(rank(q.data,q.players),q.ranking)
})

test('Kitehawk treatment effects recover an interaction with position',()=>{
 const rows=Array.from({length:400},(_,i)=>{
   const sign=i<200?1:-1
   return {x:[i/400],games:[[sign,50,1,1],[-sign,50,1,1]],hp:138}
 })
 const model=fit(rows,{count:30,depth:2})
 assert.equal(choose(model,[.2]),0)
 assert.equal(choose(model,[.8]),1)
})

test('Kitehawk counterfactuals use the identical camera up to handoff',()=>{
 const arms=[gate.osprey,players.Screen.kitehawk,players.Hatch.kitehawk]
 const policies=arms.map((a,force)=>make({route:{time:28,arms,force}}))
 const samples=policies.map((_,actor)=>run({seed:1676600000,condition:'standard',actor,seat:0,enemy:'Equinox'},policies,spread,1200).sample)
 assert.ok(samples[0]?.length>30)
 assert.deepEqual(samples[0],samples[1])
 assert.deepEqual(samples[0],samples[2])
})

test('Kitehawk frozen checkpoint precedes disjoint evaluation schedules',()=>{
 const picked=child('kitehawk/finalists'),local=child('kitehawk/local')
 assert.deepEqual(local,picked.selected)
 const seen=new Set()
 for(const k of ['finalists','primary','controls']){
   const {players,data}=child('kitehawk/'+k)
   if(k!=='finalists')assert.deepEqual(players.Kitehawk,local)
   assert.ok(data.seed>=1670000000&&data.seed+data.n*data.enemies.length*data.conditions.length<=1680000000)
   for(let i=0;i<data.n*data.enemies.length*data.conditions.length;i++){
     assert.ok(!seen.has(data.seed+i))
     seen.add(data.seed+i)
   }
 }
})
test('Kitehawk verifies raw paired intervals on new starts',async()=>{
 const {compare}=await import('../season7/kitehawk/measure.js')
 for(const k of ['primary','controls']){
  const {data,report}=child('kitehawk/'+k)
  assert.deepEqual(compare(data,'Kitehawk'),report.Kitehawk.all)
 }
})

test('The public duel path plays both Factory checkpoints in either seat',async()=>{
 const {duel}=await import('../season6/duel.js')
 const {model}=await import('../season7/kitehawk/run.js')
 const {players,data}=child('kitehawk/primary')
 assert.equal(data.enemies[0],'Equinox')
 assert.equal(data.conditions[0],'standard')
 for(const [id,name] of [['Kitehawk','kitehawk'],['Gate','osprey']]){
   const pilot=child(name+'/local')
   assert.deepEqual(pilot,players[id])
   for(const seat of [0,1]){
     const g=duel({seed:data.seed,seat,policies:[pilot,model('equinox')],limit:data.limit})
     assert.deepEqual([g.result,g.ticks,...g.hp],data.rows[id][seat])
   }
 }
})

test('Replaying both searches and handoff fits verifies the complete Kitehawk workload',async()=>{
 const {replay}=await import('../season7/kitehawk/replay.js')
 assert.deepEqual(replay(),child('kitehawk/work'))
})

test('Kitehawk transfer checks all 14 delivery settings with common starts',async()=>{
 const {analyze,panels}=await import('../season7/kitehawk/transfer.js')
 const q=child('kitehawk/transfer')
 const evidence=analyze('transfer',q)
 assert.equal(evidence.whole.starts,1344)
 assert.equal(Object.keys(evidence.conditions).length,14)
 assert.equal(evidence.whole.after.w,959)
 assert.equal(evidence.whole.base.w,901)
 assert.equal(evidence.opponents.Windrose.after.w,235)
 assert.equal(evidence.conditions.loss.after.l,192)
 assert.ok(evidence.whole.delta.lo>0)
 assert.ok(evidence.opponents.Windrose.delta.lo<0)
 assert.ok(panels.transfer.seed+evidence.whole.starts<=panels.general.seed)
 assert.throws(()=>analyze('transfer',{...q,hash:''}))
})
