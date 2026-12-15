import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createMainsail} from '../season7/mainsail/index.js'
import {regression,residual} from '../season7/mainsail/residual.js'
import {summarize} from '../season7/mainsail/report.js'
import {pilot,eq,screen} from '../season7/mainsail/run.js'
import {builds} from '../season7/mainsail/stats.js'

test('Mainsail linear fit learns a signed relationship and resets per episode',()=>{
 const model=regression(2,1)
 for(let i=0;i<80;i++){
   const x=i%2?1:-1
   model.update([1,x],.2+.5*x)
 }
 assert.ok(Math.abs(model.predict([1,1])-.7)<.02)
 assert.ok(Math.abs(model.predict([1,-1])+.3)<.02)
 assert.equal(regression(2,1).predict([1,1]),0)
})
test('Mainsail trains only at observed crossings and discards broken histories',()=>{
 const b={x:425,y:0},f={gridX:0,gridY:0}
 for(const missing of [false,true]){
   const learn=residual({gain:1})
   learn.observe(f,0,b)
   learn.shift(f,0,b,0,0,0,0)
   assert.equal(learn.count(),0)
   for(let t=1;t<=48;t++)learn.observe(f,t,t===4&&missing?undefined:b)
   assert.equal(learn.count(),missing?0:1)
 }
})
test('Mainsail missing fan returns unchanged command once per camera tick',()=>{
 const p=pilot(screen.Resist)
 let calls=0
 const a={dx:1,dy:0,aimX:.4,aimY:.6,fire:true}
 const act=createMainsail(p,3000,()=>{calls++;return a})
 for(let tick=0;tick<100;tick++){
   const f={tick,alive:true,gridX:0,gridY:0,entities:[]}
   assert.equal(act(f),a);assert.equal(act(f),a)
 }
 assert.equal(calls,100)
 assert.equal(act.sample().changes,0)
})
test('Mainsail build comparisons are legal and do not alter the reference',()=>{
 for(const p of Object.values(builds)){
   const w=pilot(p)
   assert.equal(w.build.tank,42)
   assert.equal(w.build.stats.reduce((s,v)=>s+v),33)
   if(p)assert.deepEqual(w.mainsail.planning,eq.build)
 }
 assert.deepEqual(pilot(screen.Resist).build,eq.build)
 assert.deepEqual(eq,read('models/equinox.json'))
})
test('Mainsail pilot schedules reproduce paired scores',()=>{
 const data=read('season7/mainsail/retest.json')
 const results=summarize(data)
 assert.deepEqual(results.all.Resist.wdl,[26,18,20])
 assert.equal(results.all.Resist.delta.starts,32)
 assert.equal(results.all.Resist.delta.mean,3/64)
 data.rows.Resist.pop()
 assert.throws(()=>summarize(data))
})

test('Mainsail can swap wings while preserving forward bearing and motion',()=>{
 const slots=[0,3,6,8,11,14]
 const action={dx:0,dy:1,fire:true}
 let active=0
 const act=createMainsail(pilot(screen.Resist),3000,f=>{
   const g=Math.max(0,slots.indexOf(f.tick%16)),theta=-g*Math.PI/12
   return {...action,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
 })
 for(let tick=0;tick<100;tick++){
   const circle=(x,y,radius,color=15)=>({x,y,radius,sides:1,color})
   const entities=[circle(425,0,34),circle(365,0,14),circle(375,-28,10),circle(375,28,10)]
   const observed=slots.indexOf((tick+14)%16)
   if(observed===0)entities.push(circle(65,0,14,2))
   if(observed>0)for(const sign of [-1,1]){
     const theta=sign*observed*Math.PI/12
     entities.push(circle(55*Math.cos(theta),55*Math.sin(theta),10,2))
   }
   const a=act({alive:true,tick,gridX:0,gridY:0,entities})
   assert.equal(a.dx,0);assert.equal(a.dy,1);assert.equal(a.fire,true)
   const g=slots.indexOf(tick%16)
   if(tick>=48&&g>0){
     const corrected=Math.atan2(540*a.aimY,960*a.aimX)
     assert.ok(Math.abs(corrected-g*Math.PI/12)<1e-9)
     active++
   }
 }
 assert.ok(active>10&&act.sample().changes>=active)
})
test('Mainsail held-out set replays paired outcomes and lag fallback',()=>{
 const data=read('season7/mainsail/confirm.json')
 const results=summarize(data)
 assert.deepEqual(results.all.Brake.wdl,[122,54,74])
 assert.deepEqual(results.all.Baseline.wdl,[113,59,78])
 assert.equal(results.all.Brake.delta.starts,125)
 assert.equal(results.lag.Brake.active,0)
 for(const id of ['Brake','Resist'])
   assert.deepEqual(data.rows[id].slice(-50),data.rows.Baseline.slice(-50))
})
