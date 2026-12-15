import test from 'node:test'
import assert from 'node:assert/strict'
import {route,forecast,createEddy} from '../season7/eddy/index.js'
import {inputs,state} from '../season7/eddy/features.js'
import {fit} from '../season7/eddy/fit.js'
import {game,baseline} from '../season7/eddy/games.js'
import {targets,fresh} from '../season7/eddy/field.js'
import {digest} from '../season7/matched.js'
const sample={x:0,y:0,a:300,b:0,nx:1,ny:0,d:300,u:0,v:0,vx:1,vy:2,ax:0,ay:0,units:[]}
const base={dx:0,dy:0,aimX:0,aimY:0,fire:true}
test('turn away from a crossing escort on either side',()=>{
 for(const sign of [1,-1]){
  const units=[{x:100,y:sign*100,u:0,v:0}]
  const a=route({...sample,units},base,{})
  assert.equal(a.dy,-sign);assert.equal(a.dx,1)
 }
})
test('do not turn toward an escort that has passed behind',()=>{
 const units=[{x:-200,y:60,u:0,v:0}]
 assert.equal(route({...sample,units},base,{}).dy,0)
})
test('the forecast depends on the movement command',()=>{
 const x=state(sample,base,1000)[0],y=state(sample,{...base,dx:1},1000)[0]
 assert.equal(inputs(x,20).length,24)
 assert.notDeepEqual(inputs(x,20),inputs(y,20))
 assert.equal(forecast(y,20),20)
 const w=Array(24).fill(0);w[13]=1
 assert.equal(forecast(y,20,w)-forecast(x,20,w),20)
})
test('ridge regularizes underdetermined samples',()=>{
 const x=Array(24).fill(0);x[0]=1
 assert.equal(fit([[x,2],[x,4]],1)[0],2)
})
test('no visible Factory means no change to the prior',()=>{
 let calls=0
 const act=createEddy({aim:true,route:true},5000,()=>{calls++;return base})
 const f={alive:true,tick:0,gridX:0,gridY:0,entities:[]}
 assert.equal(act(f),base);assert.equal(act(f),base)
 assert.equal(calls,1);assert.equal(act.changed(),false)
})
test('all transfer pilots are distinct Factory controllers',()=>{
 const group=Object.values({...targets,...fresh})
 assert.ok(group.every(w=>w.build.tank===52))
 assert.equal(new Set(group.map(w=>digest(w))).size,11)
})
test('invalid schedule is rejected before simulation',()=>{
 assert.throws(()=>game({seed:2029999999,seat:0,condition:'center'},baseline,targets.School))
})
import {reflect} from '../season7/eddy/reflect.js'
test('reflect keeps the ray aligned with the body',()=>{
 const off=Math.PI/12
 const units=[{x:200*Math.cos(3*off),y:200*Math.sin(3*off),u:0,v:0}]
 const prior={...base,aimX:.55}
 const a=reflect({...sample,units},prior,{},1,2,300*Math.cos(off),300*Math.sin(off))
 const center=Math.atan2(a.aimY*540,a.aimX*960)
 assert.ok(Math.abs(center-off-off)<1e-10)
 assert.equal(reflect(sample,prior,{},0,2,300,0),prior)
})
