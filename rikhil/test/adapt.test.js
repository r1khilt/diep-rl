import test from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {duel,options} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {launch,rad,muzzle,cruise,travel} from '../season7/breakwater/fan.js'
import {monitor} from '../season7/adapt/clock.js'
import {variants,Still,Tidal} from '../season7/adapt/variants.js'
const seed=1199000000

function synthetic(times,period,scale){
 const shots=[]
 return t=>{
   const g=times.indexOf((t+period-2)%period)
   if(t>=2&&g>=0){
     for(const sign of g?[-1,1]:[1])shots.push({g,t,angle:sign*g*rad})
   }
   const entities=[]
   for(const shot of shots){
     const h=t-shot.t
     if(h>5)continue
     const d=muzzle[shot.g]+travel[h]+cruise*(scale-1)*h+cruise*scale*(1-.9**(h+1))
     entities.push({x:d*Math.cos(shot.angle),y:d*Math.sin(shot.angle),color:2,radius:shot.g?10:14,sides:1})
   }
   return {entities,gridX:0,gridY:0,tick:t}
 }
}

test('Fan calendar infers early wings, long cycles and projectile speed two ticks in advance',()=>{
 for(const [times,period,scale] of [[launch,16,1],[[0,2,5,7,10,12],16,.957],[[0,3,6,9,12,14],17,1.041]]){
   const frame=synthetic(times,period,scale),watch=monitor()
   for(let t=0;t<130;t++){
     const q=watch(frame(t),t)
     if(t<48)continue
     assert.ok(q.ready)
     assert.equal(q.period,period)
     assert.deepEqual(q.times,times)
     assert.equal(q.group,times.indexOf(t%period))
     assert.ok(Math.abs(q.scale-scale)<1e-6)
   }
 }
})

test('The calendar abstains on a missing frame or too few releases',()=>{
 const frame=synthetic(launch,16,1),watch=monitor()
 for(let t=0;t<=65;t++){
   if(t===45)continue
   const q=watch(frame(t),t)
   if(t<16||t>45)assert.equal(q.ready,false)
 }
})

test('Nominal cadence keeps the original visible-shot policy on identical frames',()=>{
 const make=duelWorker()
 for(const [i,rival] of [Tidal,variants.Cover].entries()){
   const sim=make({seed:seed+i,side:3000},'center',[Still.build,rival.build])
   const base=createAgent(Still,3000),a=createAgent(variants.Tune,3000),b=createAgent(rival,3000)
   let [f,g]=sim.observe()
   for(let t=0;t<500&&f.alive&&g.alive;t++){
     const command=base(f)
     assert.deepEqual(a(f),command)
     ;[f,g]=sim.step([command,b(g)])
   }
 }
})

test('Missing and delayed frames preserve Tidal commands and outcomes',()=>{
 for(const [i,condition] of ['lag','arrival'].entries()){
   const run=w=>duel({...job(w,Tidal,seed+10+i,0,condition,240),stride:20})
   assert.deepEqual(run(variants.Tilt),run(Tidal))
 }
})

test('Estimation and firing are invariant to absolute and repeated camera ticks',()=>{
 const w={...variants.Tilt,adapt:{...variants.Tilt.adapt,collect:true}}
 const p=options(seed+21,'physics'),sim=duelWorker()(p,'center',[w.build,Tidal.build])
 const a=createAgent(w,p.side),b=createAgent(w,p.side),rival=createAgent(Tidal,p.side)
 let [f,g]=sim.observe(),seen=0
 for(let t=0;t<500&&f.alive&&g.alive;t++){
   const command=a(f),copy={...structuredClone(f),tick:f.tick+319}
   const sample=a.pull()
   if(sample)seen++
   assert.deepEqual(b(copy),command)
   assert.deepEqual(b.pull(),sample)
   assert.deepEqual(b(copy),command)
   assert.equal(b.pull(),undefined)
   ;[f,g]=sim.step([command,rival(g)])
 }
 assert.ok(seen>0)
})

test('Held-out camera calibration measures releases before they are visible',async()=>{
 const {read}=await import('../season6/common.js')
 const traces=read('season7/adapt/verification.json')
 assert.equal(traces.length,50)
 const physics=traces.filter(r=>r.condition==='physics')
 assert.equal(physics.length,40)
 for(const q of traces){
   assert.equal(q.missedLock,0)
   assert.equal(q.total,q.correct)
   assert.equal(q[48].ready,true)
   assert.ok(Math.abs(q[48].scale-q.speed)<.015)
 }
 assert.equal(physics.reduce((s,q)=>s+q.correct,0),1466)
 assert.equal(physics.reduce((s,q)=>s+q.old,0),530)
 assert.equal(physics.reduce((s,q)=>s+q.falseAlarms,0),0)
})

test('Locked Flip replays confirmed outcomes and preserves paired standard scores',async()=>{
 const {read}=await import('../season6/common.js')
 const {expand}=await import('../season7/ripple/report.js')
 const {byCalendar}=await import('../season7/adapt/report.js')
 const flip=read('season7/adapt/flip.json')
 const {physics,standard,profiles}=read('season7/adapt/confirmation.json')
 const {screen,repeat}=read('season7/adapt/development.json')
 const control=read('season7/adapt/control.json')
 assert.deepEqual(flip,variants.Flip)
 assert.deepEqual(standard.games.Flip,standard.games.Still)
 assert.deepEqual(control.games.Flip,control.games.Tidal)
 assert.ok(control.repeats.Flip.every(k=>k===control.n*2))
 const groups=byCalendar(physics,profiles,'Flip')
 assert.deepEqual(groups.long.score.Flip,[27,6,23])
 assert.deepEqual(groups.long.score.Still,[5,33,18])
 const starts=new Set()
 for(const q of [screen,repeat,physics,standard,control]){
   assert.equal(q.usage.jobs,q.n*2*q.tasks.length*Object.keys(q.games).length)
   for(const task of q.tasks)for(let i=0;i<q.n;i++){
     assert.ok(!starts.has(task.seed+i))
     starts.add(task.seed+i)
   }
 }
 const i=profiles.findIndex(p=>p.period===17)
 const row=expand(physics,'Flip')[2*i]
 assert.equal(duel(job(flip,Tidal,row.seed,row.seat,row.condition,1500)).result,row.result)
})
