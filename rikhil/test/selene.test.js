import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {compile,equip,createSeleneAgent} from '../season7/selene/index.js'
import {gate,observer,step} from '../season7/selene/watch.js'
import {group,bearing} from '../season7/selene/menu.js'
const load=k=>read('season7/selene/'+k+'.json')
const body={x:360,y:0,color:15,sides:1,radius:34}
const pair=(r,k)=>[-1,1].map(sign=>({x:body.x-r*Math.cos(k*step),y:sign*r*Math.sin(k*step),radius:10,sides:1,color:15}))
const center={x:260,y:0,radius:14,sides:1,color:15}
const frame=(tick,entities)=>({alive:true,tick,gridX:0,gridY:0,healthFraction:1,entities})
test('Selene recognizes two distant pair widths with a center, never one width alone',()=>{
 const detect=gate()
 assert.equal(detect(frame(2,[body,center,...pair(96,1)]),body),false)
 assert.equal(detect(frame(4,[body,center,...pair(92,1)]),body),false)
 assert.equal(detect(frame(6,[body,...pair(100,3)]),body),true)
 const stale=gate()
 stale(frame(0,[body,center,...pair(90,2)]),body)
 assert.equal(stale(frame(60,[body,center,...pair(80,4)]),body),false)
})
test('Selene repeats its action menu every eight commands and can reverse a wing',()=>{
 const s={line:.45,d:500}
 assert.deepEqual(Array.from({length:8},(_,i)=>group(16+2*i)),[0,1,-1,2,3,4,-1,5])
 for(const g of [0,1,2,3,4,5]){
   assert.ok(Math.abs(bearing(s,g,6)+g*step-s.line)<1e-9)
   assert.ok(Math.abs(bearing(s,g,19)-g*step-s.line)<1e-9)
 }
})
test('Selene reproduces the learned score surfaces exported from PyTorch',()=>{
 const [X,Y]=load('witness'),net=compile()
 let max=0
 for(const [j,x] of X.entries()){
   const predictions=net(x)
   assert.equal(predictions.length,52)
   for(let i=0;i<52;i++)max=Math.max(max,Math.abs(predictions[i]-Y[j][i]))
 }
 assert.ok(max<1e-5)
 const fit=load('fit'),samples=load('samples')
 assert.equal(samples.reduce((a,b)=>a+b),fit.train+fit.valid)
 assert.equal(samples.length,210)
})
test('Selene preserves the pilot through invalid timing and caches commands',()=>{
 const a={dx:0,dy:1,fire:true,aimX:.33,aimY:0}
 const vortex=read('models/vortex.json')
 let n=0
 const act=createSeleneAgent(equip(vortex),3000,()=>()=>{n++;return a})
 const watch=observer(3000)
 for(let i=0;i<60;i++){
   const f=frame(i,[body,center,...pair(90,1+i%2)])
   assert.ok(!watch(f).active)
   assert.equal(act(f),a);assert.equal(act(f),a)
 }
 assert.equal(n,60)
 assert.throws(()=>createSeleneAgent(equip(vortex,{unexpected:true}),3000,()=>{}))
 const registered=createAgent(equip(vortex),3000)
 assert.ok(registered(frame(0,[])).fire)
 assert.equal(registered.stats.changed,0)
})
test('Selene keeps all labels, starts and controller hashes aligned',async()=>{
 const {check}=await import('../season7/selene/run.js')
 const {training,held}=await import('../season7/selene/game.js')
 assert.equal(Object.keys(training).length,7)
 assert.equal(Object.keys(held).length,7)
 assert.ok(Object.keys(held).every(id=>!Object.hasOwn(training,id)))
 const seen=new Set(load('collection').map(q=>q.seed))
 for(const [id,n] of [['screen',42],['confirm',140],['duel',40]]){
   const out=load(id)
   assert.equal(out.rows.length,n)
   const results=check(id,out)
   assert.equal(results.Selene.usage[2],0)
   assert.ok(results.Selene.usage[1]>0)
   for(const {job} of out.rows)if(job.seat===0){
     assert.ok(!seen.has(job.seed))
     seen.add(job.seed)
   }
 }
})
test('Selene guard records cover both seats of all nonmirror training lines',()=>{
 const rows=load('guard')
 assert.equal(rows.length,220)
 const others=rows.filter(r=>['lag7','thin'].includes(r.condition))
 assert.equal(new Set(others.map(r=>r.enemy)).size,34)
 for(const row of rows){
   assert.ok(row.n>0)
   assert.equal(row.changes.Selene,0)
   assert.equal(row.changes.Press,0)
 }
})
test('Selene independent replication panels have distinct seeds',async()=>{
 const {panels}=await import('../season7/selene/scale.js')
 const {plan}=await import('../season7/polar/bench.js')
 const seen=new Set()
 for(const panel of Object.values(panels)){
   for(const q of plan(panel))if(q.seat===0){
     assert.ok(!seen.has(q.seed))
     seen.add(q.seed)
   }
 }
})
