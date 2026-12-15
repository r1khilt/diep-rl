import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {router,createSonar,tokens} from '../season7/sonar/index.js'
import {Sonar,tactics} from '../season7/sonar/panel.js'
import {roster} from '../season7/facets/panel.js'
import {expand} from '../season7/ripple/report.js'

for(const mode of ['full','mean','frame'])test('Sonar Torch parity '+mode,()=>{
 const net=read('season7/sonar/sonar-'+mode+'.json')
 const forward=router(net)
 const rows=read('season7/sonar/sonar-fixture.json')
 assert.equal(rows.length,12)
 rows.forEach((row,i)=>assert.ok(Math.abs(forward(row)-net.trace[i])<.00001))
})
test('Sonar ignores friendly entities and metadata, uses one base action per tick',()=>{
 const a={radius:14,sides:1,color:15,x:50,y:10}
 const f={alive:true,tick:1,gridX:0,gridY:0,entities:[a]}
 assert.deepEqual(tokens(f),tokens({...f,enemy:'Ranger',entities:[{...a,id:50},{...a,self:true},{...a,color:10}]}))
 let calls=0
 const act=createSonar(Sonar,1,()=>{calls++;return {dx:1,dy:0,fire:false}})
 assert.equal(act(f),act(f))
 assert.equal(calls,1)
})
test('Sonar pilot uses changed tactics, disjoint training seeds and both seats',()=>{
 const data=read('season7/sonar/pilot.json')
 const seen=new Set()
 for(const name in data.games)for(const g of expand(data,name)){
   assert.notDeepEqual(tactics[g.enemy].wild,roster[g.enemy].wild)
   assert.ok(g.seed>=1421000000&&g.seed<1430000000)
   const key=[name,g.seed,g.seat].join()
   assert.ok(!seen.has(key))
   seen.add(key)
 }
 assert.equal(seen.size,data.usage.jobs)
})

import {packet,digest} from '../season7/sonar/packet.js'
import {merge} from '../season7/sonar/merge.js'
import {Polar,Beacon,Facets} from '../season7/facets/panel.js'
test('Sonar independent training and scaled runtime parity',()=>{
 const evidence=read('season7/sonar/sonar-scale-training.json')
 assert.equal(evidence.usage.jobs,8192)
 assert.equal(evidence.seed,1423000000)
 assert.ok(evidence.nonempty>8000)
 const rows=read('season7/sonar/sonar-scale-fixture.json')
 for(const mode of ['full','mean','frame']){
   const net=read('season7/sonar/sonar-scale-'+mode+'.json')
   const predict=router(net)
   rows.forEach((row,i)=>assert.ok(Math.abs(predict(row)-net.trace[i])<.00001))
 }
})
test('Sonar scale packet keeps all controls, disjoint seeds and validated joins',()=>{
 const starts=new Set()
 const shards=[0,1,2,3].map(i=>{
   const q=packet(i)
   assert.deepEqual(q.actors.Polar,Polar)
   assert.deepEqual(q.actors.Facets,Facets)
   assert.deepEqual(q.actors.Glint,Beacon)
   assert.deepEqual(q.tactics,tactics)
   for(const task of q.tasks)for(let j=0;j<q.n;j++){
     starts.add(task.seed+j)
   }
   const games=Object.fromEntries(Object.keys(q.actors).map(k=>[k,Array(1024).fill(0)]))
   return {tasks:q.tasks,n:q.n,limit:q.limit,games,usage:{jobs:6144,ticks:6144},sha256:digest(q)}
 })
 assert.equal(starts.size,2048)
 assert.equal(Math.min(...starts),1424000000)
 assert.equal(Math.max(...starts),1424002047)
 assert.equal(merge(shards).usage.jobs,24576)
 assert.throws(()=>merge(shards.reverse()))
})

test('All Sonar replication shards recover paired actor scores',async()=>{
  const {interval}=await import('../season7/stats.js')
  const shards=read('season7/sonar/replication.json')
  const q=merge(shards)
  assert.deepEqual(q.usage,{jobs:24576,ticks:9359352})
  const rows=name=>expand(q,name).map(g=>({...g,condition:g.enemy+'/'+g.condition}))
  const a=rows('Sonar')
  assert.equal(a.filter(r=>r.result===1).length,3643)
  assert.equal(rows('Frame').filter(r=>r.result===1).length,3665)
  const delta=interval(a,rows('Frame'),4000,q.tasks[0].seed)
  assert.ok(delta.hi<0&&delta.starts===2048)
  assert.equal(delta.mean,-22/4096)
  shards[2].sha256='x'
  assert.throws(()=>merge(shards))
})
