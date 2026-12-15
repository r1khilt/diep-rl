import test from 'node:test'
import assert from 'node:assert/strict'
import {detector,opening,createBramble} from '../season7/bramble/index.js'
import {decode,starts} from '../season7/bramble/train.js'
import {enemies,play} from '../season7/bramble/games.js'
import {schedule} from '../season7/bramble/check.js'
const object=(x,y,radius=12,sides=3,color=15)=>({x,y,radius,sides,color})
const body=object(350,0,34,1)
const tri=[body,object(390,0),object(330,35),object(330,-35)]
const mega=[body,object(310,0,24)]
const frame=(tick,entities)=>({alive:true,tick,entities,gridX:0,gridY:0})
test('Bramble recognizes separate simultaneous launch angles and rejects lookalikes',()=>{
 assert.equal(detector()(frame(2,tri)),'Tri')
 assert.equal(detector()(frame(2,mega)),'Mega')
 for(const list of [
   [body,object(390,0),object(410,10)],
   [body,object(390,0),object(330,35,14)],
   [body,object(390,0),object(330,35,12,3,2)],
   [body,object(180,0,24)],
   [...mega,object(400,0,15)],
   [...mega,object(370,0,7,1)]
 ])assert.equal(detector()(frame(2,list)),undefined)
})
test('Bramble searches for a clear path through the projected screen',()=>{
 const q={x:250,y:15,r:12,u:0,v:0}
 assert.equal(opening(420,0,[],3,4),0)
 assert.equal(opening(420,0,[q],3,0),0)
 assert.ok(opening(420,0,[q],3,4)<0)
 assert.ok(opening(420,0,[{...q,y:-15}],3,4)>0)
})
test('Bramble preserves regular cadence and does not advance on repeated frames',()=>{
 for(const stride of [1,2]){
   let calls=0
   const base={dx:0,dy:1,aimX:.6,aimY:.1,fire:true}
   const act=createBramble({Tri:decode(starts[0])},3000,()=>{calls++;return base})
   for(let i=0;i<18;i++){
     assert.equal(act(frame(i*stride,tri)),base)
     assert.equal(act(frame(i*stride,tri)),base)
   }
   assert.equal(calls,18)
   assert.deepEqual(act.bramble(),{kind:'Tri',changes:0})
 }
})
test('Bramble validation policies differ and both seats share one starting layout',()=>{
 const jobs=schedule(0,8)
 assert.equal(jobs.length,1024)
 assert.equal(new Set(jobs.map(q=>q.seed)).size,512)
 for(const name of ['Tri','Mega']){
   const opponents=['','Chase','Strafe','Fast','Mutant'].map(s=>JSON.stringify(enemies[name+s]))
   assert.equal(new Set(opponents).size,5)
 }
})
test('Bramble supports both seats and leaves a non-target matchup intact',()=>{
 const p={Tri:decode(starts[0]),Mega:decode(starts[1])}
 for(const seat of [0,1]){
   const q={enemy:'44',mode:'burst',seed:1559999100,seat}
   const {kind,changes,...r}=play(q,p,240)
   assert.equal(kind,null)
   assert.equal(changes,0)
   assert.deepEqual(r,play(q,null,240))
 }
})
test('strict Bramble requires the third launch before committing',()=>{
 const detect=detector(true)
 assert.equal(detect(frame(1,tri.slice(0,3))),undefined)
 assert.equal(detect(frame(2,[...tri.slice(0,3),object(330,38)])),undefined)
 assert.equal(detect(frame(3,tri)),'Tri')
})
test('release gate ignores a centered cluster of old traps and detects a fresh muzzle ring',()=>{
 const detect=detector('release')
 const old=[body,object(440,0),object(305,78),object(305,-78)]
 assert.equal(detect(frame(20,old)),undefined)
 assert.equal(detect(frame(21,tri)),'Tri')
})
