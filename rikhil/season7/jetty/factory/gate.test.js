import assert from 'node:assert/strict'
import test from 'node:test'
import {createFactory} from './index.js'
import {read} from '../../../season6/common.js'

const base=read('models/squall.json')
const command=Object.freeze({dx:-1,dy:0,aimX:-.43,aimY:.27,fire:true})
const square={color:15,radius:31,sides:4,x:461,y:90}
const minion={color:15,radius:17,sides:1,x:186,y:-81}
const launch={color:2,radius:14,sides:1,x:61,y:0}
const frame=(tick,...entities)=>({alive:true,tick,gridX:120,gridY:-80,entities})

test('Factory response requires a square and minion together and a continuous, on-time opening',()=>{
  for(const cut of [undefined,24]){
    for(const onTime of [false,true]){
      const actor=createFactory({...base,jetty:{factory:{cut,feint:.1}}},4000,()=>command)
      assert.equal(actor(null),command)
      for(const t of [0,1,2])assert.equal(actor(frame(t,...(onTime&&t===2?[launch]:[]))),command)
      assert.equal(actor(frame(3,square)),command)
      assert.equal(actor(frame(4,minion)),command)
      assert.equal(actor(frame(5,square,{...minion,color:2})),command)
      const f=frame(6,square,minion),before=structuredClone(f)
      const action=actor(f)
      if(onTime)assert.notEqual(action.dx,command.dx)
      else assert.equal(action,command)
      assert.deepEqual(f,before)
      assert.equal(actor(f),action)
      assert.equal(actor(frame(7,square)),command)
      assert.equal(actor(frame(9,square,minion)),command)
      assert.equal(actor(frame(10,square,minion)),command)
    }
  }
})
