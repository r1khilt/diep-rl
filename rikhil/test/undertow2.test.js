import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {plan} from '../season7/polar/bench.js'
import {digest} from '../season7/matched.js'
import {tracker} from '../season7/undertow2/track.js'
import {compile,position} from '../season7/undertow2/network.js'
import {check} from '../season7/undertow2/run.js'
import {path,training} from '../season7/undertow2/game.js'
import {panels,Vortex,Echo} from '../season7/undertow2/scale.js'
import {createUndertow2} from '../season7/undertow2/index.js'
const frame=(tick,entities=[])=>({tick,gridX:0,gridY:0,alive:true,healthFraction:1,entities})
const obj=(x,y,radius=7,sides=1)=>({x,y,radius,sides,color:15})
test('Undertow requires the two Gunner Trapper silhouettes and tracks departures causally',()=>{
 const readFrame=tracker(4000)
 const a=readFrame(frame(0,[obj(20,511,34),obj(60,250)]))
 assert.equal(a.kind,undefined)
 const b=readFrame(frame(2,[obj(70,200),obj(40,450,15,3)]))
 assert.equal(b.kind,'Gunner')
 assert.equal(b.seen,false)
 assert.equal(b.age,2)
 assert.equal(b.shots.length,1)
 assert.equal(b.h.length,24)
 assert.equal(b.tokens[0].length,12)
 assert.equal(b.shots[0].u,5)
 assert.equal(b.shots[0].v,-25)
 assert.equal(readFrame(frame(132)).known,false)
})
test('Undertow attention tolerates empty sets and is invariant to token ordering',()=>{
 const s=tracker(4000)(frame(0,[obj(100,230),obj(70,280),obj(67,12)]))
 const model=read(path('network')),first=compile(model),second=compile(model)
 const a=first(s),b=second({...s,tokens:s.tokens.toReversed()})
 assert.ok(a.every((q,i)=>Number.isFinite(q)&&Math.abs(q-b[i])<1e-9))
 const pred=first({...s,tokens:[]})
 assert.ok(pred.every(Number.isFinite))
 for(const h of [0,7,36,60,120]){
   const {x,y}=position(s,pred,h)
   assert.ok(Math.max(Math.abs(x),Math.abs(y))<=s.edge)
 }
})
test('Undertow adapter preserves inputs outside its gate and verifies build',()=>{
 let calls=0
 const a={aimX:1,aimY:0,dx:-1,dy:1,fire:true}
 const bot=createUndertow2(Echo,3000,(w,size)=>{
   assert.equal(w,Vortex);assert.equal(size,3000)
   return ()=>{calls++;return a}
 })
 for(let i=0;i<12;i++){
   const f=frame(i,[obj(100,0),obj(50,90,15,3)])
   assert.equal(bot(f),a);assert.equal(bot(f),a)
 }
 assert.equal(calls,12)
 assert.throws(()=>createUndertow2({...Echo,build:{tank:42,stats:[]}},3000,()=>{}))
})
test('Undertow scaled manifests are disjoint from fitting and have paired seats',()=>{
 const seen=new Set(Object.values(training).map(digest)),seeds=new Set()
 let games=0
 for(const c of Object.values(panels)){
   for(const w of Object.values(c.bench)){
     assert.ok(!seen.has(digest(w)));seen.add(digest(w))
   }
   const jobs=plan(c)
   games+=jobs.length*Object.keys(c.players).length
   for(let i=0;i<jobs.length;i+=2){
     const j=jobs[i]
     assert.deepEqual(jobs[i+1],{...j,seat:1})
     assert.ok(!seeds.has(j.seed));seeds.add(j.seed)
   }
 }
 assert.equal(games,72768)
})
test('Undertow validates the local data splits, schedule and exported recurrent model',()=>{
 const report=read(path('fit')),collection=read(path('collection'))
 assert.deepEqual(report.games,[360,72])
 assert.equal(collection.reduce((v,r)=>v+r.frames,0),report.frames[0]+report.frames[1])
 assert.equal(collection.length,432)
 for(const i of [0,1])assert.ok(report.meanDistance[2][i][3]<report.meanDistance[1][i][3])
 const seen=new Set(collection.map(r=>r.seed))
 for(const id of ['screen','confirm','unseen']){
   const data=read(path(id))
   const summary=check(id,data)
   assert.ok(summary.Echo.usage[2]>0)
   assert.equal(summary.Echo.usage[3],0)
   assert.ok(summary.Joint.usage[3]>0)
   for(const row of data.rows){
     if(id!=='screen')assert.ok(!Object.hasOwn(training,row.job.enemy))
     if(row.job.seat===0){
       assert.ok(!seen.has(row.job.seed))
       seen.add(row.job.seed)
     }
   }
 }
})
test('Undertow replay guard has no recorded changes outside the target gate',()=>{
 const guard=read(path('safety'))
 assert.equal(guard.length,96)
 for(const r of guard){
   assert.ok(r.frames>0)
   assert.equal(Object.keys(r.stats).length,5)
   assert.deepEqual(new Set(Object.values(r.stats)),new Set([0]))
 }
})
test('Undertow matches the PyTorch recurrent export on a saved camera sequence',async()=>{
 const {parity}=await import('../season7/undertow2/verify.js')
 assert.ok(parity(read(path('witness')))<1e-5)
})
test('Undertow hidden-only replay uses exactly the confirmation layouts',async()=>{
 const {diagnostic}=await import('../season7/undertow2/hidden.js')
 const summary=diagnostic(read(path('hidden')),read(path('confirm')))
 assert.equal(summary.Echo.vsHidden.starts,108)
})
