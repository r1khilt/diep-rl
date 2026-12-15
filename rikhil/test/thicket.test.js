import test from 'node:test'
import assert from 'node:assert/strict'
import {lane,createThicket} from '../season7/thicket/index.js'
import {rivals,game} from '../season7/thicket/games.js'
const trap=(x,y,v=0)=>({x,y,v,u:0,r:15})
test('Thicket ignores traps behind and past the target',()=>{
 assert.equal(lane(400,0,[trap(-60,0),trap(500,0)],0),0)
})
test('Thicket chooses the freer lane and mirrors it',()=>{
 assert.equal(lane(400,0,[trap(230,20)],0),-1)
 assert.equal(lane(400,0,[trap(230,-20)],0),1)
 assert.equal(lane(400,0,[trap(230,-20,5)],0),-1)
})
test('Thicket requires both parts of the signature',()=>{
 const a={dx:0,dy:1,aimX:0,aimY:1}
 let calls=0
 const act=createThicket({move:false,aim:false},2200,()=>{calls++;return a})
 const item=(sides,radius)=>({sides,radius,x:200,y:0,color:15})
 const f={alive:true,tick:1,gridX:0,gridY:0,entities:[item(3,15)]}
 assert.equal(act(f),a)
 assert.equal(act(f),a)
 assert.equal(calls,1)
 assert.equal(act.record().kind,null)
 act({...f,tick:5,entities:[item(1,7)]})
 assert.equal(act.record().kind,'Gunner')
})
test('Thicket disabled residual reproduces Orrery on both seats',()=>{
 for(const seat of [0,1]){
   const q={enemy:'GT',seat,mode:'burst',seed:1709900000}
   const a=game(q,null),b=game(q,{move:false,aim:false})
   assert.equal(b.changes,0)
   assert.deepEqual([b.hp,b.result,b.ticks],[a.hp,a.result,a.ticks])
 }
})
test('Thicket validation mutations are distinct from training',()=>{
 assert.equal(new Set(Object.values(rivals).map(r=>JSON.stringify(r))).size,9)
})

import {read,count} from '../season6/common.js'
import {estimate} from '../season7/polar/score.js'
import {modes8,pair} from '../season7/thicket/games.js'
test('Thicket controls reuse idle games and the archive retains all paired changes',()=>{
 const get=id=>read('season7/thicket/'+id+'.json')
 const {all,usage,matched,n}=get('candidate')
 let seed=1705100000
 const jobs=['',3,4,5,6,7,'B0','B1','B2'].flatMap(i=>modes8.flatMap(mode=>
   Array.from({length:n},()=>pair(seed++,'GT'+i,mode)).flat()))
 assert.equal(jobs.length,matched.length)
 const [base,up]=[0,1].map(i=>matched.map((row,j)=>{
   if(!row[4])assert.deepEqual([row[1],row[3]],[row[0],row[2]])
   return {...jobs[j],condition:jobs[j].mode,tank:32,result:row[i],ticks:row[i+2]}
 }))
 assert.deepEqual(estimate(up,base,true,1709990000),all.delta)
 for(const [id,records] of Object.entries({base,up})){
   const {w,l,d,ticks}=count(records)
   assert.deepEqual([w,l,d,ticks],[all[id].w,all[id].l,all[id].d,all[id].ticks])
 }
 const controls=get('controls'),guard=get('guard')
 assert.equal(guard.rows.reduce((s,r)=>s+r[5],0),guard.ticks)
 assert.equal(guard.rows.filter(r=>r[4]).length,0)
 assert.equal(controls.noLead.simulated.games,matched.filter(r=>r[4]).length)
 const costs=[get('diagnostic'),usage,guard]
 for(const r of Object.values(controls)){
   const ablated=up.map((q,i)=>({...q,result:r.outcomes[i]}))
   assert.deepEqual(estimate(up,ablated,true,1709500001),r.delta)
   costs.push(r.simulated)
 }
 assert.deepEqual(['games','ticks'].map(k=>costs.reduce((s,r)=>s+r[k],0)),[8610,3028354])
})
