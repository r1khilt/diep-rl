import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {config} from '../season7/squint/config.js'
import {schedule as training} from '../season7/squint/shard.js'
import {createSquint} from '../season7/squint/index.js'
import {release,geometry,encode,recorder} from '../season7/squint/vision.js'
import {select,defaults} from '../season7/squint/aim.js'
import {run,profiles} from '../season7/squint/games.js'
import {stress} from '../season7/transfer/stress.js'
import {compile,reflect} from '../season7/intercept/network.js'
import {pack,signature,bytes} from '../season7/intercept/shard.js'

const c=config(1280100000,256,850)
const seed=1289000000,fire={fire:true,dx:1,dy:0,aimX:.52,aimY:0}
const target=(t,y=0)=>({t,x:0,y:0,rx:430,ry:y,ux:0,uy:0,vx:0,vy:0,d:430,nx:1,ny:0,
 out:[0,0,0,0],incoming:[0,0,0,0]})

test('Delayed motion and bounded travel are estimated from previous commands',()=>{
 const when={delay:6,g:2,certainty:1}
 const a=geometry(target(21),when,fire,660,[{t:19,dx:1,dy:0}])
 const b=geometry(target(21),when,fire,660,[])
 assert.ok(a.dx>0&&a.r<b.r)
 assert.ok(a.h>6&&a.h<52)
 const x=encode(target(21),a,[],660)
 assert.equal(x.length,36)
 assert.ok(x.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=120))
 const p=Float64Array.from({length:17},(_,i)=>Number(i===15))
 const action=select(target(21),{...b,tilt:0,g:0,base:0},p,{foes:[]},defaults,fire)
 assert.ok(action.aimY>0)
 assert.deepEqual([action.dx,action.dy,action.fire],[1,0,true])
})

test('Release selection respects measured offsets and half-rate slots',()=>{
 const s={c:{points:12,offset:2,times:[0,3,6,8,11,14],period:16},t:64}
 assert.equal(release(s),undefined)
 s.c.offset=6
 assert.deepEqual(release(s),{delay:6,g:0,certainty:1,kind:'fixed'})
 assert.equal(release(s,{kind:'stable',active:false}),undefined)
 const q=release(s,{kind:'stable',active:true,group:4,delay:5})
 assert.deepEqual(q,{delay:5,g:4,certainty:1,kind:'half'})
})

test('Labels mature from subsequent deliveries and vanish on a lost target or long gap',()=>{
 const log=recorder(),geo={tx:430,ty:0,line:0,h:3,scale:4,g:0,r:430,base:0}
 log.observe(target(0));log.add(target(0),geo,[])
 log.observe(target(2,4))
 assert.equal(log.sample().rows.length,0)
 log.observe({...target(4,6),y:2})
 assert.equal(log.sample().rows[0].offset,6)
 assert.equal(log.sample().interpolated,1)
 log.add(target(4),geo,[]);log.observe(undefined);log.observe(target(7))
 log.add(target(7),geo,[]);log.observe(target(13))
 assert.equal(log.sample().rows.length,1)
})

test('Retry and tick translation are inert, movement and fire stay with Northstar',()=>{
 const weights={...c.pilot,squint:{mode:'coast',collect:true}}
 const [a,b]=[0,1].map(()=>createSquint(weights,3000,()=>fire))
 const frame=t=>{
   const entities=[[34,416,40],[10,375,73],[10,375,7],[14,365,40]]
     .map(([radius,x,y])=>({radius,x,y,color:15,sides:1}))
   if(t%16===4)entities.push({radius:14,x:65,y:0,color:2,sides:1})
   return {tick:t,alive:true,entities,gridX:0,gridY:0,healthFraction:1,
      get seed(){throw Error('seed')},get profile(){throw Error('profile')}}
 }
 for(let t=0;t<240;t+=2){
   const f=frame(t),r=a(f)
   f.tick+=325
   assert.deepEqual(b(f),r)
   assert.deepEqual(b(f),r)
   assert.deepEqual([r.dx,r.dy,r.fire],[1,0,true])
 }
 assert.ok(a.sample().changed>0)
 assert.deepEqual(a.sample(),b.sample())
})

test('Recorder preserves the original stress trajectory including ordered packet coalescing',()=>{
 for(const [seat,condition] of ['half','jitter'].entries()){
   const q={seed:seed+seat,seat,condition,enemy:'Tidal',actor:'Record'}
   const original=stress({seed:q.seed,seat,policies:[c.pilot,c.train.Tidal],limit:500,transport:profiles[condition]})
   const g=run(q,{Record:{...c.pilot,squint:{mode:'record'}}},c.train,500)
   for(const k of ['hp','ticks','result','timeout'])assert.deepEqual(g[k],original[k])
   const packed=pack(g)
   assert.ok(packed.n>0&&packed.n<=g.sample.active)
   assert.equal(Buffer.from(packed.data,'base64').length,packed.n*bytes)
 }
})

test('Training shards reconstruct every start exactly once with both physical seats',()=>{
 const games=training(c,0,c.starts)
 assert.deepEqual(games,[...training(c,0,63),...training(c,63,c.starts-63)])
 assert.throws(()=>training(c,0,c.starts+1))
 for(const enemy of Object.keys(c.train))for(const condition of c.modes)
   assert.equal(games.filter(g=>g.enemy===enemy&&g.condition===condition&&g.seat===1).length,16)
})

test('Exported network agrees with Torch and reflects signed features',()=>{
 const fit=read('season7/squint/training.json')
 assert.equal(signature(c),fit.hash)
 const predict=compile(read('season7/squint/network.json'))
 const {x,p}=fit.report.reference
 const q=predict(x),r=predict(reflect(x))
 assert.ok(q.every((v,i)=>Math.abs(v-p[i])<1e-6&&Math.abs(v-r[16-i])<1e-10))
 assert.ok(Math.abs(q.reduce((a,b)=>a+b,0)-1)<1e-10)
 for(const name of ['pilot','learned','coast']){
   assert.ok(Math.abs(fit.by.all.overlap[name]-fit.report.test.geometric[name].overlap)<.0002)
 }
 assert.equal(fit.usage.labels,Object.values(fit.report.sizes).reduce((a,b)=>a+b,0))
})

test('Paired archives retain every seat, use independent starts and replay the learned policy',async()=>{
 const {expand}=await import('../season7/ripple/report.js')
 const {compare}=await import('../season7/drift/report.js')
 const screen=read('season7/squint/screen.json'),held=read('season7/squint/confirmation.json')
 const starts=new Set(training(c,0,c.starts).map(q=>q.seed))
 for(const block of [screen,held]){
   assert.equal(block.hash,signature(c))
   const length=block.n*2*block.tasks.length
   assert.equal(block.usage.jobs,length*Object.keys(block.games).length)
   for(const id of Object.keys(block.games))assert.equal(expand(block,id).length,length)
   for(const q of block.tasks)for(let i=0;i<block.n;i++){
     assert.ok(!starts.has(q.seed+i))
     starts.add(q.seed+i)
   }
 }
 assert.ok(held.tasks.every(t=>!Object.hasOwn(c.train,t.enemy)))
 const report=compare(held,'Squint')
 assert.equal(report.all.points.starts,128)
 assert.deepEqual(report.all.scores.Squint,[219,32,5])
 assert.deepEqual(report.all.scores.Pilot,[167,70,19])
 assert.deepEqual(report.all.scores.Coast,[176,64,16])
 assert.equal(report.all.deltas.Pilot.points.mean,45/256)
 assert.ok(report.all.deltas.Coast.points.lo>0)
 const weights={...c.pilot,squint:{mode:'learned',net:read('season7/squint/network.json')}}
 const g=expand(held,'Squint').find(q=>q.enemy==='Duelist'&&q.condition==='short')
 const game=run({...g,actor:'Squint'},{Squint:weights},c.held,held.limit)
 assert.equal(g.result,game.result)
})

test('Clean and other-class checks preserve the pilot with no aim override',()=>{
 const data=read('season7/squint/controls.json')
 assert.equal(data.usage.jobs,data.checks.length*2+data.results.length)
 assert.equal(data.results.length,data.conditions.length*data.enemies.length*2)
 for(const q of data.checks){
   assert.equal(q.changed,0)
   assert.deepEqual(q.squint,q.pilot)
 }
})

test('The additional fan strategies use disjoint starts and retain paired controls',async()=>{
 const {expand}=await import('../season7/ripple/report.js')
 const {variants}=await import('../season7/squint/challenge.js')
 const data=read('season7/squint/challenge.json'),{controls}=data
 assert.deepEqual(controls.enemies,Object.keys(variants(c.pilot)))
 assert.equal(data.usage.jobs,controls.terminals.length+2*data.games.Squint.length)
 assert.equal(data.games.Squint.length,240)
 assert.equal(data.games.Pilot.length,240)
 const rows=expand(data,'Squint')
 assert.ok(rows.every(q=>q.seed>=1285000000&&q.seed<controls.seed))
 for(const [j,n] of controls.distinct.entries()){
   const found=new Set()
   for(const i of controls.enemies.keys()){
     const k=2*(j*controls.enemies.length+i)
     found.add(JSON.stringify(controls.terminals.slice(k,k+2)))
   }
   assert.equal(found.size,n)
 }
})
