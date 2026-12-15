import test from 'node:test'
import assert from 'node:assert/strict'
import {createSurge,width} from '../season7/surge/index.js'
import {game} from '../season7/surge/run.js'

const ordinary={dx:1,dy:0,aimX:33,aimY:222,fire:true}
const frame=(tick,factory=false)=>({tick,alive:true,entities:[
 {color:15,sides:factory?4:1,radius:factory?31:34,x:0,y:255}
]})
test('Surge uses visible Factory silhouette, caches repeated frames and preserves aim',()=>{
 let calls=0
 const w=Array(width).fill(0)
 w[6]=2
 const act=createSurge({surge:w},3000,()=>{calls++;return ordinary})
 assert.deepEqual(act(frame(1)),ordinary)
 const move=act(frame(2,true))
 assert.deepEqual(move,{...ordinary,dx:0,dy:1})
 assert.equal(act(frame(2)),move)
 assert.equal(calls,2)
 assert.deepEqual(act({alive:true,tick:3,entities:[]}),ordinary)
})
test('Surge diffuses sub-key rotations and rejects corrupt coefficients',()=>{
 const w=Array(width).fill(0)
 w[0]=.2
 const act=createSurge({surge:w},3000,()=>ordinary)
 assert.equal(act(frame(1)).dy,0)
 assert.equal(act(frame(2)).dy,1)
 assert.throws(()=>createSurge({surge:[NaN]},3000,()=>ordinary))
})
test('zero Surge is an exact frozen Facets control under delay on both seats',()=>{
 for(const seat of [0,1]){
   const q={seed:1460099000,seat,condition:'lag',enemy:seat?'Quay':'Aurora'}
   assert.deepEqual(game(q,Array(width).fill(0),100),game(q,null,100))
 }
})

import {classify,createBreach} from '../season7/surge/breach.js'
import {match} from '../season7/surge/trials.js'
import {shortlist} from '../season7/surge/verify.js'
const observed=(sides,radius,color=15)=>({sides,radius,color,x:320,y:0})
const camera=(tick,...entities)=>({tick,alive:true,entities,gridX:0,gridY:0})
test('Breach requires recent hostile trap and companion round silhouettes',()=>{
 const detect=classify()
 assert.equal(detect(camera(1,observed(3,12),observed(1,10,2))),undefined)
 assert.equal(detect(camera(32,observed(1,10))),undefined)
 assert.equal(detect(camera(33,observed(3,12))),'Auto')
 assert.equal(detect(camera(91,observed(3,15),observed(1,7))),'Auto')
 assert.equal(classify()(camera(11,observed(3,15),observed(1,7))),'Gunner')
})
test('Breach leaves the pilot alone before detection and after losing contact',()=>{
 const params={gap:600,margin:0,trap:0,bullet:0,flank:0,wall:0,follow:0,lock:1,orbit:0,screen:0,chase:0,base:0}
 const act=createBreach({Auto:params},3000,()=>ordinary)
 const body=observed(1,34)
 assert.equal(act(camera(1,body)),ordinary)
 const move=act(camera(2,body,observed(3,12),observed(1,10)))
 assert.deepEqual(move,{...ordinary,dx:-1})
 assert.equal(act(camera(2)),move)
 assert.equal(act(camera(42)),ordinary)
 assert.deepEqual(act.usage(),{kind:'Auto',active:1,changes:1})
})
test('Breach selection keeps the exact pilot and deduplicates repeated winners',()=>{
 const a=Array(12).fill(1),rows=[{}, {a,score:1},{a,score:0}]
 const list=shortlist({history:[rows,rows],gens:2})
 assert.equal(list.length,2)
 assert.equal(list[0],null)
 assert.equal(list[1].gap,1)
})
test('Breach disabled heads exactly reproduce Polar against both trap classes',()=>{
 for(const [seat,enemy] of ['Auto','Gunner'].entries()){
   const q={seed:1468009000,seat,enemy,mode:'lag'}
   const {kind,active,changes,...row}=match(q,{},125)
   assert.equal(active+changes,0)
   assert.deepEqual(row,match(q,null,125))
 }
})

import {match as polarMatch,encode} from '../season7/polar/bench.js'
import {enemies} from '../season7/surge/trials.js'
import {read} from '../season6/common.js'
test('Breach controls match Polar bench across layout and channel changes',()=>{
 const spec={players:{Polar:read('models/polar.json')},bench:enemies,limit:124}
 for(const [i,mode] of ['open','burst','uneven','sampled'].entries()){
   const q={seed:1468009001+i,seat:i%2,enemy:'Auto',mode}
   assert.deepEqual(encode(match(q,null,spec.limit)),polarMatch(spec,{...q,condition:mode},'Polar'))
 }
})

import {schedule} from '../season7/surge/scale.js'
test('SurgeTrap shards partition matched layouts within the reserved seeds',()=>{
 const all=new Set()
 for(const enemy of ['Auto','Gunner']){
   const jobs=Array.from({length:8},(_,i)=>schedule(enemy,3,256,i,8)).flat()
   assert.equal(jobs.length,24*256*2)
   for(const q of jobs){
     assert.ok(q.seed>=1469950000&&q.seed<1470000000)
     const id=q.seed+'/'+q.seat
     assert.ok(!all.has(id));all.add(id)
   }
 }
})

import {createSurgeTrap} from '../season7/surge/breach.js'
import {arms} from '../season7/surge/timing-search.js'
test('Gunner rhythm preserves movement and needs two camera gaps and a class cue',()=>{
 const act=createSurgeTrap({Gunner:arms[1]},3000,()=>ordinary)
 const frame=t=>camera(t,observed(1,34),observed(1,7),observed(3,15))
 for(const tick of [0,1,2,3,5])assert.equal(act(frame(tick)),ordinary)
 const out=act(frame(7))
 assert.equal(out.dx,ordinary.dx)
 assert.equal(out.dy,ordinary.dy)
 assert.equal(out.fire,ordinary.fire)
 assert.ok(Number.isFinite(out.aimX)&&Number.isFinite(out.aimY))
 assert.equal(act(frame(7)),out)
 assert.equal(act.usage().changes,1)
})
test('Combined SurgeTrap exactly preserves single-head behavior for each class',()=>{
 const Auto=read('season7/surge/auto0.json').config.Auto,Gunner=arms[1]
 for(const [seat,enemy] of ['Auto','Gunner'].entries()){
   const q={seed:1468009100+seat,seat,enemy,mode:'uneven'}
   const both=match(q,{Auto,Gunner},220)
   assert.ok(both.changes>0)
   assert.deepEqual(both,match(q,seat?{Gunner}:{Auto},220))
 }
})
