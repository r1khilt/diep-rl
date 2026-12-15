import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {createSounder,detector} from '../season7/sounder/signal.js'
import {path,training,held} from '../season7/sounder/game.js'
import {learn} from '../season7/sounder/fit.js'
import {fresh,configs,summarize} from '../season7/sounder/run.js'

const frame=(tick,entities)=>({tick,entities,alive:true,healthFraction:1,gridX:0,gridY:0})
const circle=(radius,x,y,color=15)=>({sides:1,radius,x,y,color})
const units=t=>[circle(17,25,490-t*4),circle(9,0,430-t*4),...(t===4?[circle(14,65,0,2)]:[])]
const body={color:15,sides:4,radius:31,x:80,y:490}
const base={dx:0,dy:1,fire:true,aimX:.1,aimY:.2}
test('Sounder needs persistent escorts and refuses isolated projectiles',()=>{
 for(const remove of [9,17]){
   const observe=detector(4000)
   for(let t=0;t<32;t+=2)assert.equal(observe(frame(t,units(t).filter(q=>q.radius!==remove))),undefined)
 }
 const obs=detector(4000)
 for(const t of [0,2])assert.equal(obs(frame(t,units(t))),undefined)
 assert.equal(obs(frame(4,units(4))).a.length,20)
})
test('Sounder retires at first body, round rival or irregular frame and keeps repeated commands',()=>{
 for(const stop of [body,circle(34,0,350),null]){
   let frames=0
   const act=createSounder({aim:true},4000,()=>{frames++;return base})
   for(let t=0;t<=6;t+=2){
     const f=frame(t,units(t))
     const a=act(f)
     assert.equal(act(f),a)
     if(t>=4)assert.notEqual(a,base)
     else assert.equal(a,base)
   }
   assert.equal(frames,4)
   assert.equal(act(frame(stop?8:9,stop?[stop,...units(8)]:units(9))),base)
   assert.equal(act(frame(stop?10:11,units(10))),base)
 }
})
test('Sounder model reproduces across all held-out folds',()=>{
 const rows=read(path('train')),fit=read(path('fit'))
 assert.equal(rows.length,384)
 assert.ok(rows.every(r=>r.at===null||r.at>0))
 assert.equal(digest(learn(rows)),digest(fit))
 assert.ok(fit.cv.find(q=>q.ridge===fit.ridge).degrees<fit.cv[0].degrees)
 assert.equal(new Set([...Object.values(held),...Object.values(training),...Object.values(fresh())].map(digest)).size,11)
})
test('Sounder selection uses only its development panel',()=>{
 const table=summarize(read(path('selection')))
 const names=Object.keys(table).slice(1)
 const best=names.reduce((a,b)=>table[a].score>=table[b].score?a:b)
 assert.deepEqual(configs()[best],read(path('model')))
})
test('Sounder test sets have distinct paired seeds and no negative activation',()=>{
 const seen=new Set()
 for(const id of ['selection','hidden','fresh','ordinary','repeat','negative']){
   const rows=read(path(id)).rows
   const counts={selection:160,hidden:288,fresh:192,ordinary:480,repeat:720,negative:144}
   if(id in counts)assert.equal(rows.length,counts[id])
   for(let j=0;j<rows.length;j+=2){
     const {job}=rows[j]
     assert.ok(!seen.has(job.seed))
     seen.add(job.seed)
     assert.equal(job.seat,0)
     assert.deepEqual(rows[j+1].job,{...job,seat:1})
   }
   for(const {results} of rows){
     for(const [r,t,x,y,a,c] of Object.values(results)){
       assert.equal(r,+(x>0)-+(y>0))
       assert.ok(t>0&&t<=1500&&c>=0&&a>=c)
     }
     if(id==='negative')assert.deepEqual(results.Vortex,results.Selected)
   }
 }
})

test('Sounder centroid control uses the exact hidden starts and gate',async()=>{
 const {compare}=await import('../season7/sounder/centroid.js')
 const out=read(path('centroid')),hidden=read(path('hidden'))
 const stats=compare(out,hidden)
 assert.equal(stats.Selected.delta.starts,144)
 for(const [i,g] of out.results.entries())assert.equal(g[4]>0,hidden.rows[i].results.Selected[4]>0)
})
