import test from 'node:test'
import assert from 'node:assert/strict'
import {ridge,teacher,training} from '../season7/estrel/fit.js'
import {game,schedule,train} from '../season7/estrel/games.js'
import {thrust,position} from '../season7/estrel/tether.js'
import {context,inputs} from '../season7/estrel/intercept.js'
import {school,createEstrel} from '../season7/estrel/index.js'
test('new labels do not change the School action history',()=>{
 const r=ridge(50,50)
 for(const seat of [0,1]){
  const q={seed:1793999990,condition:'center',seat}
  assert.deepEqual(game(q,{},train.Vortex,teacher(r)),game(q,{},train.Vortex))
 }
 const result=r.solve()
 assert.ok(result.count>0&&result.w.every(Number.isFinite))
})
test('a common cursor can keep the lead unit bearing while changing motion',()=>{
 for(const [r,x,y] of [[90,-1,0],[200,0,1],[500,1,0]]){
  const [u,v]=thrust(r,0)
  assert.ok(u===x&&v===y)
 }
 const s={x:0,y:0,a:200,b:0,t:12,nx:1,ny:0,age:0,team:[{x:0,y:0,u:0,v:0,birth:0}]}
 const a={aimX:90*.9/960,aimY:0,fire:true}
 const b=position(s,a,{range:0,wing:0},2,8)
 assert.ok(b.aimX>a.aimX);assert.equal(b.aimY,0)
})
test('regularized regression handles insufficient samples',()=>{
 const r=ridge(2,1)
 r.add([1,0],2,1);r.add([1,0],4,1)
 assert.deepEqual(r.solve(),{count:2,w:[2,0]})
})
test('two spatial axes share a finite basis even before the team appears',()=>{
 const s={x:0,y:0,a:50,b:0,t:0,u:0,v:0,nx:1,ny:0,vx:0,vy:0,d:50,team:[],rounds:[]}
 for(const x of context(s,{dx:0,dy:1},600)){
  const a=inputs(x,20)
  assert.equal(a.length,50);assert.ok(a.every(Number.isFinite))
 }
})
test('training emits mirrored seats without crossing the allocation',()=>{
 const q=schedule({...training,bench:train})
 for(let i=0;i<q.length;i+=2){
  assert.deepEqual({...q[i],seat:1},q[i+1])
  assert.ok(q[i].seed>=1793100000&&q[i].seed<1794000000)
 }
 assert.throws(()=>game({seed:1794000000,seat:0,condition:'center'},{},train.Vortex))
})
test('controller is a registered legal Factory and caches repeated ticks',()=>{
 const a=createEstrel({tether:{range:0,wing:0}},3000)
 assert.equal(school.build.tank,52)
 const f={alive:true,tick:0,healthFraction:1,gridX:0,gridY:0,entities:[]}
 assert.equal(a(f),a(f))
})
import {verify} from '../season7/estrel/audit.js'
import {load} from '../season7/estrel/games.js'
test('regenerate selection and verify legal builds, start separation and rollup',()=>{
 assert.ok(verify().games>14724)
})
test('frozen Factory challenger replays two seats on a fresh start',()=>{
 const {spec,rows}=load('leaders')
 for(const [i,q] of schedule(spec).slice(0,2).entries())
  assert.deepEqual(game(q,load('local'),train[q.enemy]),rows.Estrel[i])
})
