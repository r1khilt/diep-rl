import test from 'node:test'
import assert from 'node:assert/strict'
import {learner,createStarling} from '../season7/starling/index.js'
import {schedule} from '../season7/starling/evaluate.js'
import {game,rivals,names} from '../season7/starling/games.js'

test('Starling causal forecasts converge to uniform displacement and stay immutable',()=>{
 const observe=learner()
 let row
 for(let i=0;i<60;i++)row=observe(i,4*i,-2*i)
 const d=row.offset(17)
 assert.ok(Math.hypot(d[0]-68,d[1]+34)<2)
 assert.equal(observe(59,100,100),row)
 for(let i=60;i<100;i++)observe(i,0,0)
 assert.deepEqual(row.offset(17),d)
})
test('Starling resets stale velocity after disappearance',()=>{
 const observe=learner()
 observe(1,3,4);observe(3,12,16)
 assert.deepEqual(observe(25,40,40).offset(10),[0,0])
})
test('Starling leaves fallback unchanged and only advances on unique frames',()=>{
 let calls=0
 const raw={dx:1,dy:0,aimX:.5,aimY:0},act=createStarling({},2000,()=>{calls++;return raw})
 const f={tick:1,alive:true,entities:[],gridX:0,gridY:0}
 assert.equal(act(f),raw)
 assert.equal(act(f),raw)
 assert.equal(calls,1)
 assert.equal(act.record().changes,0)
})
test('Starling separates evaluation starts and mutations',()=>{
 const rows=schedule(0,8)
 assert.equal(rows.length,1536)
 assert.equal(new Set(rows.map(r=>r.seed)).size,768)
 for(const id of names){
   assert.equal(new Set(Array.from({length:8},(_,i)=>JSON.stringify(rivals[id+i]))).size,8)
   assert.ok(!rows.some(r=>[id+0,id+1,id+2].includes(r.enemy)))
 }
 for(let i=0;i<rows.length;i+=2)assert.deepEqual({...rows[i],seat:1},rows[i+1])
})
test('Starling disabled residual replicates frozen game',()=>{
 for(const enemy of names){
   const q={enemy,seed:1659800000,mode:'half',seat:0}
   const a=game(q,null),b=game(q,{move:false,mix:0})
   assert.equal(b.changes,0)
   assert.deepEqual([a.result,a.hp,a.ticks],[b.result,b.hp,b.ticks])
 }
})
test('Starling strict gate preserves irregular delivery',()=>{
 for(const mode of ['burst','uneven','center','open']){
   const q={enemy:'Hunter',seed:1659800001,mode,seat:1}
   const b=game(q,{move:true,mix:0,strict:true})
   assert.equal(b.changes,0)
 }
})
