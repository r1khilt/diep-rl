import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {cadence,channels,createCloseout} from '../season7/closeout/index.js'
import {report} from '../season7/closeout/report.js'

test('Closeout estimates phase from camera-compensated launch position and expires',()=>{
 const clock=cadence()
 const s=t=>({t,x:t,y:0,rx:400-t,ry:0,row:[]})
 clock(s(0))
 assert.equal(clock({...s(1),row:[{foe:true,r:14,x:335,y:0}]}),0)
 assert.equal(clock(s(12)),11)
 assert.equal(clock(s(15)),14)
 assert.equal(clock({...s(16),row:[{foe:true,r:14,x:335,y:0}]}),0)
 assert.equal(clock(s(32)),1)
 assert.equal(clock(s(51)),undefined)
})
test('Closeout discounts a visible crossing after outgoing cover',()=>{
 const shot=(x,u,foe)=>({x,y:0,u,v:0,r:14,foe})
 const foe=shot(220,-25,true)
 const s={x:0,y:0,rx:420,ry:0,ux:0,uy:0,vx:0,vy:0,nx:1,ny:0,row:[foe]}
 const open=channels(s)
 const protectedLane=channels({...s,row:[foe,shot(70,25,false)]})
 assert.equal(protectedLane.shield,1)
 assert.ok(protectedLane.cost[4]<open.cost[4])
})
test('Closeout stays dormant when the opposing fan is missing',()=>{
 const a={dx:0,dy:1,aimX:.3,aimY:-.4,fire:true}
 let calls=0
 const act=createCloseout({closeout:{}},3000,()=>{calls++;return a})
 for(let tick=0;tick<130;tick++){
   const f={alive:true,tick,gridX:0,gridY:0,entities:[]}
   assert.equal(act(f),a)
   assert.equal(act(f),a)
 }
 assert.equal(calls,130)
 assert.equal(act.sample().changes,0)
})
test('Closeout draw conversions and accounting are reproducible',()=>{
 const data=read('season7/closeout/screen.json')
 const s=report(data)
 assert.deepEqual(s.Close.draws,[5,13,6])
 assert.deepEqual(s.Press.draws,[2,7,15])
 data.rows.Close.pop()
 assert.throws(()=>report(data))
})
test('Closeout holds the selected policy constant and shifts only phase',()=>{
 const a=read('season7/closeout/second.json'),b=read('season7/closeout/confirm.json')
 assert.deepEqual(a.variants.Turn,b.variants.Turn)
 assert.deepEqual(b.variants.Shift,{...b.variants.Turn,offset:8})
 const r=report(b)
 assert.deepEqual(r.Turn.draws,[9,66,9])
 assert.equal(r.Turn.gain.starts,80)
 assert.equal(r.Turn.drawGain.mean,0)
})
test('Closeout larger panel keeps frozen policies separate from the Hybrid',()=>{
 const a=read('season7/closeout/second.json'),b=read('season7/closeout/finish.json')
 assert.deepEqual(b.variants.Turn,a.variants.Turn)
 assert.deepEqual(b.variants.Late,a.variants.Late)
 assert.deepEqual(b.variants.Hybrid,{...a.variants.Late,safe:a.variants.Turn,cut:.5})
 const r=report(b)
 assert.deepEqual(r.Hybrid.wdl,[89,120,79])
 assert.deepEqual(r.Hybrid.draws,[30,90,29])
 assert.equal(r.Hybrid.winGain.mean,19/288)
 assert.equal(r.Hybrid.gain.starts,144)
})
