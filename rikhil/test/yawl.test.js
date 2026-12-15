import test from 'node:test'
import assert from 'node:assert/strict'
import {sense,createYawl} from '../season7/yawl/index.js'
import {fit} from '../season7/yawl/learn.js'
import {game,baseline,targets} from '../season7/yawl/games.js'
const circle=(x,y=0,radius=10)=>({x,y,radius,color:15,sides:1})
const frame=(tick,...row)=>({alive:true,tick,gridX:0,gridY:0,entities:[circle(0,0,34),...row]})
test('Auto 5 requires two spaced launches and deduplicates frames',()=>{
 const read=sense(),row=[circle(60,14),circle(60,-14)]
 for(const t of [0,0,2])assert.equal(read(frame(t,...row)),undefined)
 assert.equal(read(frame(10,...row)),'Auto5')
})
test('recognize a sequence of Streamliner radii and reject one repeated radius',()=>{
 for(const a of [[75,68,61,55,48],[75,75,75,75,75]]){
  const read=sense()
  const result=a.map((x,i)=>read(frame(i*2,circle(x))))
  assert.equal(result.at(-1),a[1]===68?'Streamliner':undefined)
 }
})
test('a visible center circle vetoes a Spread Shot lookalike',()=>{
 const read=sense()
 read(frame(1,circle(60,0,14)))
 for(let i=2;i<50;i+=8)assert.equal(read(frame(i,circle(60,14),circle(60,-14))),undefined)
})
test('ridge estimates displacement with regularization',()=>{
 const x=[1,0,0,0,0,0,0,0]
 assert.deepEqual(fit([[x,2],[x,4]],1),[2,0,0,0,0,0,0,0])
})
test('silent wrapper returns the same cached prior action',()=>{
 let calls=0
 const a={dx:0,dy:1,fire:false,aimX:0,aimY:1}
 const act=createYawl({},5000,()=>{calls++;return a})
 assert.equal(act(frame(0)),a)
 assert.equal(act(frame(0)),a)
 assert.equal(calls,1)
 assert.equal(act.changed(),false)
})
test('reject seeds outside Yawl allocation',()=>{
 assert.throws(()=>game({seed:1989999999,seat:0,condition:'center'},baseline,targets.Auto5))
})
test('movement residuals produce legal discrete controls',()=>{
 const act=createYawl({drive:1.4},5000,()=>({dx:0,dy:1,fire:false,aimX:0,aimY:1}))
 for(const t of [0,10]){
  const f=frame(t,circle(160,14),circle(160,-14))
  f.entities[0].x=100
  const a=act(f)
  for(const n of [a.dx,a.dy])assert.ok([-1,0,1].includes(n))
 }
 assert.equal(act.changed(),true)
})
