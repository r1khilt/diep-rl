import test from 'node:test'
import assert from 'node:assert/strict'
import {createStream,defaults} from './index.js'
import {slots} from './aim.js'

const weights={build:{tank:42,stats:[0,7,7,7,7,3,2,0]},riptide:{stream:{}}}
const base={dx:1,dy:1,aimX:.2,aimY:-.4,fire:false}
const enemy=(radius,x,y=0)=>({radius,x,y,sides:1,color:15})
const body=enemy(34,380)
const stream=[body,...[283,243,198,158,113].map(x=>enemy(10,x))]
const fade=[11,12,13,15,16].map((r,i)=>enemy(r,195,i*3))
const frame=(tick,objects)=>({tick,gridX:0,gridY:0,alive:true,entities:[
  ...objects,...(tick%16?[]:[{...enemy(14,55),color:2}])
]})
const ticks=[0,1,4,6,13,15,16,18,21,24,28,31,32,36]
function play(objects,list=ticks){
  const agent=createStream(weights,3000,()=>base)
  return list.map(t=>agent(frame(t,objects)))
}

test('disabled specialist and clean or regular frames preserve the pilot',()=>{
  const pilot=()=>base
  assert.equal(createStream({build:weights.build},3000,pilot),pilot)
  for(const stride of [1,2,4]){
    const actions=play(stream,Array.from({length:60},(_,i)=>i*stride))
    assert.ok(actions.every(a=>a===base))
  }
})

test('irregular frames need a dense stream and friendly release evidence',()=>{
  for(const objects of [[],[body],stream.slice(0,4)])assert.ok(play(objects).every(a=>a===base))
  const agent=createStream(weights,3000,()=>base)
  for(const t of ticks)assert.equal(agent({...frame(t,stream),entities:stream}),base)
})

test('fading small rounds keep the specialist active, other classes cancel it',()=>{
  const a=play(stream).at(-1)
  assert.notEqual(a,base)
  assert.equal(a.fire,true)
  assert.deepEqual(play([...stream,...fade]).at(-1),a)
  for(const marker of [enemy(14,240),enemy(31,300),{...enemy(10,370),sides:3}]){
    const agent=createStream(weights,3000,()=>base)
    for(const t of ticks)agent(frame(t,t===13?[...stream,marker]:stream))
    assert.equal(agent(frame(40,stream)),base)
  }
})

test('repeated frames are inert, loss of tracking returns control to pilot',()=>{
  let visits=0
  const agent=createStream(weights,3000,()=>{visits++;return base})
  for(const t of ticks){
    const f=frame(t,stream),a=agent(f)
    assert.equal(agent(f),a)
    assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
  }
  assert.equal(visits,ticks.length)
  assert.equal(agent(frame(120,[])),base)
})

test('delayed release weighting follows the calibrated fan phase',()=>{
  const s={t:16,dt:1,c:{period:16,offset:0,times:[0,3,6,8,11,14]}}
  const top=slots(s,defaults)[0]
  assert.equal(top.g,3)
  assert.equal(top.h,8)
  const prior={...defaults,catchup:1,fixed:7.5}
  assert.equal(slots({...s,dt:4},prior)[0].h,6)
})
