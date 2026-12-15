import test from 'node:test'
import {ledger as rayLedger} from '../season7/ray/count.js'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createRayAgent} from '../season7/ray/playable.js'
import {createRay} from '../season7/ray/index.js'
import {evaluate} from '../season7/ray/motion.js'
const load=k=>read('season7/ray/'+k+'.json')
const player={build:{tank:42,stats:[0,7,7,7,2,6,4,0]}}
const base=()=>({dx:-1,dy:1,fire:true,aimX:1,aimY:0})
const body={radius:31,color:15,sides:4,x:720,y:70}
const escort={radius:17,color:15,sides:1,x:480,y:40}
const frame=(tick,entities)=>({tick,gridX:0,gridY:0,alive:true,entities})
test('Ray requires a fresh square and escort and consecutive camera ticks',()=>{
 assert.equal(createRayAgent(player,3000,()=>base),base)
 assert.throws(()=>createRayAgent({},5000,()=>base))
 const bot=createRayAgent(player,4000,()=>base)
 for(const [t,entities] of [[0,[body]],[1,[escort]],[3,[body,escort]],[4,[body,escort]]]){
   assert.deepEqual(bot(frame(t,entities)),base())
 }
 assert.equal(bot.usage(),0)
})
test('Ray preserves aim, caches repeated frames and agrees with frozen research policy',()=>{
 const a=createRayAgent(player,5000,()=>base),b=createRay(load('local').steer,5000,base)
 for(let tick=0;tick<50;tick++){
   const f=frame(tick,[body,escort]),out=a(f)
   assert.equal(a(f),out)
   assert.equal(out.aimX,1)
   assert.equal(out.aimY,0)
   assert.deepEqual(out,b(f))
 }
 assert.ok(a.usage()>0)
})
test('Ray selected only from the chase panel',()=>{
 const {rows,arms}=load('chase')
 const total=arms.map((_,i)=>rows.reduce((s,r)=>s+r.out[i][0],0))
 assert.deepEqual(load('local'),arms[total.indexOf(Math.max(...total))])
 assert.equal(load('local').steer.risk,0)
 assert.ok(!load('local').guide)
})
test('Ray paired schedules reserve both seats and use disjoint starts',()=>{
 const seen=new Set()
 for(const [id,n,k] of [['screen',120,10],['travel',240,13],['guide',180,12],['focus',300,12],['chase',240,13],['primary',1200,2],['transfer',1000,2]]){
   const {rows,arms}=load(id)
   assert.equal(rows.length,n)
   assert.equal(arms.length,k)
   assert.equal(arms[0],null)
   if(k===2)assert.deepEqual(arms[1],load('local'))
   rows.forEach(({job,out},i)=>{
     assert.equal(job.seat,i%2)
     if(job.seat)assert.deepEqual({...job,seat:0},rows[i-1].job)
     else {
       assert.ok(!seen.has(job.seed)&&job.seed>=1792700000&&job.seed<1792730000)
       seen.add(job.seed)
     }
     assert.equal(out.length,k)
     for(const [r,t,changed] of out){
       assert.ok([-1,0,1].includes(r)&&t>0&&t<=1500&&changed>=0)
       if(!changed)assert.deepEqual([r,t],out[0].slice(0,2))
     }
     if(k===2&&!['open','clean'].includes(job.mode))assert.deepEqual(out[1],out[0])
   })
 }
})
test('Ray motion regression has disjoint validation games and finite predictions',()=>{
 const {metrics,games}=load('fit')
 assert.equal(games.length,300)
 assert.equal(new Set(games.map(([job])=>job.seed)).size,150)
 assert.ok(metrics.every(q=>q.learned<q.linear&&q.validation>0))
 for(const forest of load('motion')){
   assert.equal(forest.length,38)
   for(const tree of forest)assert.ok(Number.isFinite(evaluate(tree,Array(22).fill(0))))
 }
})
test('Ray process CPU sample uses matched tapes',()=>{
 const samples=load('cost')
 assert.equal(samples.length,200)
 for(const {seed,n,us} of samples){
   assert.ok(us>0&&n>0)
   for(const arm of [0,1])assert.equal(samples.filter(r=>r.seed===seed&&r.arm===arm&&r.n===n).length,5)
 }
})
import {paired} from '../season7/ray/pair/index.js'
test('Ray wing swap preserves movement and ignores missing signatures',()=>{
 const params=load('pair/local')
 const pilot=paired(params,()=>({dx:1,dy:-1,aimX:.55,aimY:0,fire:true}))
 for(let t=0;t<100;t++){
   const a=pilot(frame(t,[body]))
   assert.deepEqual(a,{dx:1,dy:-1,aimX:.55,aimY:0,fire:true})
 }
 assert.equal(pilot.usage(),0)
})
test('Ray wing comparison uses matched starts, frozen choice and separate panels',()=>{
 const chosen=load('pair/local')
 const seen=new Set()
 for(const [id,size] of [['screen',300],['confirm',900],['cross',750]]){
   const {rows,arms}=load('pair/'+id)
   assert.equal(rows.length,size)
   if(id==='screen'){
     const values=arms.map((_,i)=>rows.reduce((s,r)=>s+r.out[i][0],0))
     assert.deepEqual(arms[values.indexOf(Math.max(...values))],chosen)
   }else assert.deepEqual(arms,[null,chosen])
   rows.forEach(({job,out},i)=>{
     assert.equal(job.seat,i%2)
     if(i%2)assert.deepEqual({...job,seat:0},rows[i-1].job)
     else{
       assert.ok(job.seed>=1792704600&&job.seed<1792707000&&!seen.has(job.seed))
       seen.add(job.seed)
     }
     assert.equal(out.length,arms.length)
     for(const [r,t,n] of out){
       assert.ok([-1,0,1].includes(r)&&t>0&&t<=1500&&n>=0&&n<=t)
     }
   })
 }
 assert.equal(load('pair/cost').length,200)
})
test('Ray counts the motion fit, probe, steering and wing studies once',()=>{
  assert.deepEqual(rayLedger(),{jobs:24254,ticks:7808667})
})
