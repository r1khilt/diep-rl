import test from 'node:test'
import assert from 'node:assert/strict'
import {identify,forecast,avoid,createUpdraft} from '../season7/updraft/index.js'
import {names,rivals,game} from '../season7/updraft/games.js'
import {schedule} from '../season7/updraft/evaluate.js'

const object=(x,y,radius=14)=>({x,y,radius,sides:1,color:15})
const body=object(300,0,34)
const narrow=[object(352,28),object(352,-28)]
const wide=[object(340,36),object(340,-36)]
const frame=(tick,objects)=>({tick,gridX:0,gridY:0,alive:true,entities:[body,...objects]})
test('Updraft distinguishes rear release sequences and a perpendicular Fighter pair',()=>{
 const a=identify(),b=identify(),c=identify()
 assert.equal(a(frame(5,narrow),body),undefined)
 assert.equal(a(frame(8,wide),body),'Booster')
 for(const t of [9,23,37])assert.equal(b(frame(t,narrow),body),undefined)
 assert.equal(b(frame(51,narrow),body),'TriAngle')
 c(frame(2,[object(300,56),object(300,-56)]),body)
 for(const t of [9,23,37,51,65])assert.equal(c(frame(t,narrow),body),undefined)
})
test('Updraft rejects rapid narrow-only releases and ignores friendly pellets',()=>{
 const a=identify(),b=identify()
 for(let t=7;t<88;t+=10)assert.equal(a(frame(t,narrow),body),undefined)
 b(frame(5,narrow),body)
 assert.equal(b(frame(8,wide.map(q=>({...q,color:2}))),body),undefined)
})
test('Updraft constant-turn forecast has the straight limit and follows a quarter circle',()=>{
 const q={x:0,y:0,u:10,v:0}
 assert.deepEqual(forecast(q,8,0,500),[80,0])
 const [x,y]=forecast(q,10,Math.PI/20,500)
 assert.ok(Math.abs(x-y)<1e-6&&Math.abs(x-200/Math.PI)<1e-6)
 assert.deepEqual(forecast(q,100,0,300),[300,0])
})
test('Updraft motion risk follows the projected crossing',()=>{
 const s={x:0,y:0,ux:0,uy:0,dt:1}
 const risk=avoid([{x:265,y:55}],[{x:285,y:55}],s,2)
 assert.ok(risk[2]>risk[6])
})
test('Updraft repeated frames leave base state alone',()=>{
 let calls=0
 const a={dx:0,dy:1,aimX:0,aimY:1,fire:true}
 const act=createUpdraft({},3000,()=>{calls++;return a})
 for(const t of [0,0,1,1,2,2])assert.equal(act(frame(t,[])),a)
 assert.equal(calls,3)
})
test('Updraft opponent cohorts are disjoint and paired by seat',()=>{
 for(const id of names){
   const roster=Object.entries(rivals).filter(([k])=>k.startsWith(id))
   assert.equal(new Set(roster.map(([,w])=>JSON.stringify(w))).size,9)
 }
 const jobs=schedule(0,8)
 assert.equal(jobs.length,1536)
 assert.equal(new Set(jobs.map(q=>q.seed)).size,768)
 for(const [i,q] of jobs.entries())assert.equal(q.seat,i%2)
})
test('Updraft disabled correction preserves exact GRU outcomes',()=>{
 for(const seat of [0,1]){
   const q={seat,enemy:'Booster',mode:'uneven',seed:1629999001}
   const {kind,changes,...r}=game(q,{},200)
   assert.equal(changes,0)
   assert.deepEqual(r,game(q,null,200))
 }
})
