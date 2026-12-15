import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {detector,normalize,createHaloAim} from '../season7/haloaim/index.js'
import {watch,steer} from '../season7/haloaim/track.js'
import {halo,baselines,variants} from '../season7/haloaim/run.js'
import {rank,sample} from '../season7/haloaim/train.js'
import {pool} from '../season7/haloaim/fit.js'
import {dir,report,plan} from '../season7/haloaim/evaluate.js'
import {rng} from '../sim/engine.js'

const circle=(x,radius=10,y=0)=>({x,y,radius,sides:1,color:15})
const frame=(tick,...entities)=>({tick,alive:true,gridX:0,gridY:0,entities})
test('HaloAim requires ordered, approaching tracks after removing camera motion',()=>{
 const gate=detector()
 assert.equal(gate(frame(0,circle(300),circle(440,14))),false)
 assert.equal(gate({...frame(2,circle(200),circle(340,14)),gridX:24}),true)
 assert.equal(gate(frame(3)),true)
 for(const [r1,r2,step] of [[14,10,-39],[10,10,-39],[10,14,39],[10,14,-20]]){
   const detect=detector()
   detect(frame(0,circle(300,r1),circle(440,r2)))
   assert.equal(detect(frame(1,circle(300+step,r1),circle(440+step,r2))),false)
 }
})
test('HaloAim keeps the fallback camera and command untouched until evidence',()=>{
 const friendly={...circle(50),color:2}
 const f=frame(0,friendly,circle(300),circle(440,14),circle(600,17),circle(675,34))
 const copy=structuredClone(f)
 assert.deepEqual(normalize(f).entities.map(q=>q.radius),[10,14,14,14,34])
 const a={dx:1,dy:0,aimX:1,aimY:0,fire:true}
 let calls=0
 const bot=createHaloAim(halo(variants.pursuit),3000,obs=>{calls++;assert.equal(obs,f);return a})
 assert.equal(bot(f),a)
 assert.equal(bot(f),a)
 assert.equal(calls,1)
 assert.deepEqual(f,copy)
 assert.deepEqual(baselines.Facets,read('models/facets.json'))
})
test('HaloAim can recover a direction after a body leaves the image',()=>{
 const track=watch(1000)
 const seen=track(frame(0,circle(640,34),circle(480)))
 assert.equal(seen.nx,1)
 const s=track(frame(1,circle(440)))
 assert.equal(s.age,1)
 assert.ok(s.shots[0].u<0)
 const a=steer(s,{dx:0,dy:0,aimX:-1,aimY:0,fire:true},{recover:true})
 assert.ok(a.aimX>0)
 assert.ok([-1,0,1].includes(a.dx)&&[-1,0,1].includes(a.dy))
 assert.equal(track(frame(125)),undefined)
})
test('HaloAim reconstructs the search and both selection stages',()=>{
 const search=read(dir+'search.json'),random=rng(1480200000)
 let elite=[variants.pursuit,variants.dodge,variants.sweep]
 assert.equal(search.length,4)
 for(const {pop,ranking,data} of search){
   assert.deepEqual(pop,sample(elite,12,random))
   assert.deepEqual(rank(data),ranking)
   assert.equal(data.usage.jobs,768)
   elite=ranking.slice(0,4).map(q=>pop[q.id])
 }
 const selection=read(dir+'selection.json'),fit=read(dir+'fit.json')
 assert.deepEqual(fit.pop,pool(selection.selected))
 for(const q of [selection,fit]){
   assert.deepEqual(rank(q.data),q.ranking)
   assert.deepEqual(q.pop[q.ranking[0].id],q.selected)
 }
})
test('HaloAim reconstructs all held-out outcomes and reserves separate scale-up seeds',()=>{
 const {selected}=read(dir+'fit.json')
 const starts=new Set()
 for(const stage of ['confirm','variation','off','cadence','large','broad','guard','guarded','varied','other']){
   const {n,enemies,conditions,seed}=plan(stage,selected)
   for(let i=0;i<n*enemies.length*conditions.length;i++){
     assert.ok(!starts.has(seed+i)&&seed+i<1490000000)
     starts.add(seed+i)
   }
   if(['large','broad','guard','guarded','varied','other'].includes(stage))continue
   const record=read(dir+stage+'.json')
   assert.equal(stage,record.stage)
   assert.deepEqual(record.policy,selected)
   const summary=report(record)
   assert.equal(summary.all.Halo.wdl.reduce((s,v)=>s+v),n*2*conditions.length*enemies.length)
   record.data.tasks[0].seed++
   assert.throws(()=>report(record))
 }
})

test('HaloAim cadence guard holds until an irregular or full-rate step',async()=>{
 const {everyOther}=await import('../season7/haloaim/cadence.js')
 const hold=everyOther()
 assert.deepEqual([31,33,35,35,37,38,40].map(hold),[true,true,true,true,true,false,false])
})
test('guarded runs reproduce fallback outcomes on every strict two-tick start',()=>{
 const {games,n,tasks}=read(dir+'cadence.json').data
 const expected=games.Halo.map((_,i)=>{
   const {condition}=tasks[Math.floor(i/(2*n))]
   return (['arrival','half'].includes(condition)?games.Facets:games.Original)[i]
 })
 assert.deepEqual(games.Halo,expected)
})
