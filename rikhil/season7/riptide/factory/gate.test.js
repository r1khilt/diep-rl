import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../../../season6/common.js'
import {createAgent} from '../../../season4/agents.js'
import {createFactory} from './index.js'
import {game} from '../../harbor/arena.js'
import {legal,preset} from '../../builds.js'

const Jetty=read('models/jetty.json')
const make=factory=>({...Jetty,riptide:{factory}})
const cmd=Object.freeze({dx:-1,dy:0,aimX:-.5,aimY:0,fire:true})
const box={x:413,y:55,radius:31,color:15,sides:4}
const unit={x:191,y:-120,radius:17,color:15,sides:1}
const pellet={x:185,y:-101,radius:9,color:15,sides:1}
const launch={x:63,y:0,radius:14,color:2,sides:1}
const frame=(tick,...entities)=>({tick,alive:true,gridX:100,gridY:70,entities})

test('Factory tactics need visual evidence, a timely first volley and uninterrupted frames',()=>{
  for(const factory of [{forecast:{}},{aim:{}},{seek:360,limit:410}]){
    for(const timely of [false,true]){
      const actor=createFactory(make(factory),4000,()=>cmd)
      assert.equal(actor(null),cmd)
      assert.equal(actor(frame(0)),cmd)
      assert.equal(actor(frame(1)),cmd)
      assert.equal(actor(frame(2,...(timely?[launch]:[]))),cmd)
      assert.equal(actor(frame(3,box)),cmd)
      assert.equal(actor(frame(4,unit)),cmd)
      assert.equal(actor(frame(5,pellet)),cmd)
      const f=frame(6,box,unit),before=structuredClone(f),a=actor(f)
      if(timely)assert.notEqual(a.dx,cmd.dx)
      else assert.equal(a,cmd)
      assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
      assert.deepEqual(f,before)
      assert.equal(actor(f),a)
      assert.equal(actor(frame(8,box,unit)),cmd)
      assert.equal(actor(frame(9,box,unit)),cmd)
    }
  }
})
test('A minion must persist beside an observed pellet before an offscreen pursuit',()=>{
  const actor=createFactory(make({forecast:{}}),4000,()=>cmd)
  for(const t of [0,1,2,3,4]){
    const f=frame(t,unit,pellet,...(t===2?[launch]:[]))
    if(t<4)assert.equal(actor(f),cmd)
    else assert.notEqual(actor(f),cmd)
  }
})
test('Opening inputs agree with Jetty against every other legal class',()=>{
  for(const id of legal){
    if(id===52)continue
    const ref=createAgent(Jetty,3000)
    const player=make({forecast:{}})
    const rival={build:preset(id),pilot:{}}
    game({player,rival,condition:'standard',seed:1902899000+id,limit:36,seat:0},(f,a)=>{
      assert.deepEqual(a,ref(f),'unexpected activation vs tank '+id)
    })
  }
})

test('The optional flank gate distinguishes an early wide approach from a late turn',()=>{
  for(const opening of [true,false]){
    const actor=createFactory(make({flank:{until:17,width:40,speed:4.7}}),4000,()=>cmd)
    const central={...unit,x:215,y:26}
    for(let t=0;t<17;t++)assert.equal(actor(frame(t,box,central,...(t===2?[launch]:[]))),cmd)
    const a=actor(frame(17,box,opening?unit:central))
    if(opening)assert.notEqual(a,cmd)
    else assert.equal(a,cmd)
    const later=actor(frame(18,box,unit))
    if(opening)assert.notEqual(later,cmd)
    else assert.equal(later,cmd)
  }
})
