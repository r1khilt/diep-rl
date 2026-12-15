import test from 'node:test'
import assert from 'node:assert/strict'
import {watch,risks,createLeeward} from '../season7/leeward/index.js'
import {classes,enemies,play} from '../season7/leeward/games.js'
import {schedule} from '../season7/leeward/evaluate.js'

const obj=(x,y,radius,sides=1,color=15)=>({x,y,radius,sides,color})
const frame=(t,...entities)=>({alive:true,tick:t,gridX:5*t,gridY:0,entities})
const l=t=>({x:5*t,y:0,t,dt:t?1:0,ux:5,uy:0})
test('Leeward tracks persistent camera-relative bodies in world space',()=>{
 const detect=watch()
 for(let t=0;t<3;t++){
   const s=detect(frame(t,obj(500-24*t,10,18)),l(t))
   assert.equal(s.kind,t===2?'Rocketeer':undefined)
   if(t)assert.equal(s.row[0].u,-19)
 }
})
test('Leeward requires a triangular companion for Hybrid and ignores fading circles',()=>{
 const a=watch(),b=watch()
 for(let t=0;t<5;t++){
   const q=obj(490-22*t,10,24)
   assert.equal(a(frame(t,q,obj(440,80,14,3,2)),l(t)).kind,undefined)
   assert.equal(b(frame(t,obj(420-19*t,0,16+t)),l(t)).kind,undefined)
 }
 assert.equal(a(frame(5,obj(430,40,14,3)),l(5)).kind,'Hybrid')
})
test('Leeward corridor forecasts penalize moving into an approaching path',()=>{
 const p={boost:1,margin:18}
 const paths=risks({...l(0),ux:0},[{x:280,y:70,r:24,u:-15,v:0,steps:3}],p,2)
 assert.ok(paths[7]>paths[1])
 assert.ok(risks(l(0),[{x:280,y:70,r:24,u:15,v:0,steps:3}],p,2).every(v=>v===0))
})
test('Leeward duplicate delivered frames advance the pilot once',()=>{
 let calls=0
 const a={dx:1,dy:0,aimX:.2,aimY:0,fire:true}
 const act=createLeeward({},3000,()=>{calls++;return a})
 for(const t of [0,0,2,2,3])assert.equal(act(frame(t)),a)
 assert.equal(calls,3)
})
test('Leeward schedules disjoint Wild variations and pairs both seats',()=>{
 for(const id of classes){
   const worlds=Object.entries(enemies).filter(([k])=>k.startsWith(id)).map(([,v])=>JSON.stringify(v))
   assert.equal(new Set(worlds).size,9)
 }
 const jobs=schedule(0,8)
 assert.equal(jobs.length,1536)
 assert.equal(new Set(jobs.map(q=>q.seed)).size,768)
 for(const [i,q] of jobs.entries())assert.equal(q.seat,i%2)
})
test('Leeward passthrough exactly preserves Sextant GRU under drop and jitter',()=>{
 for(const [seat,mode] of ['burst','uneven'].entries()){
   const q={seat,mode,seed:1609999000,enemy:'Rocketeer'}
   const {active,kind,changes,...g}=play(q,{},160)
   assert.equal(active+changes,0)
   assert.deepEqual(g,play(q,'GRU',160))
 }
})
