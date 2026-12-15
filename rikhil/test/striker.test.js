import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {duel,options} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {createStriker,striker,fanClock} from '../season7/striker/index.js'

test('Striker follows the visible fan when reload time shifts',()=>{
  for(const [cycle,slots] of [
    [16,[0,3,6,8,11,14]],
    [16,[0,3,6,8,11,13]],
    [17,[0,3,6,9,11,14]],
    [17,[0,3,6,9,12,14]]
  ]){
    const clock=fanClock()
    for(let t=0;t<4*cycle;t++){
      const seen=t>=2?slots.indexOf((t-2)%cycle):-1
      const {group,lag}=clock(t,1,seen===0,seen>0?2:0)
      assert.equal(lag,false)
      if(t>=2*cycle&&slots.includes(t%cycle))assert.equal(group,slots.indexOf(t%cycle))
    }
  }
})
test('Striker interrupts attack for an incoming drone and ignores its fading outline',()=>{
  const bot=createStriker(striker(),3000)
  const body={color:15,sides:1,x:470,y:0,radius:34}
  const drone={color:15,sides:3,x:0,y:-210,radius:14}
  const frame={alive:true,tick:0,gridX:0,gridY:0,healthFraction:1,entities:[body,drone]}
  const first=bot(frame)
  assert.ok(first.fire&&first.aimY<-.9)
  assert.ok(bot({...frame,tick:1,entities:[body,{...drone,radius:16}]}).aimX>.5)
})
test('Striker uses only delivered frames, including delayed, skipped and repeated frames',()=>{
  const make=duelWorker(),w=striker(),enemy=read('models/pioneer.json')
  for(const mode of ['standard','lag','physics']){
    const sim=make(options(300900000,mode),'center',[w.build,enemy.build])
    const bot=createAgent(w,3000),shifted=createStriker(w,3000),rival=createAgent(enemy,3000)
    assert.deepEqual(bot(null),{})
    let frames=sim.observe()
    for(let t=0;t<125;t++){
      const f=structuredClone(frames[0]),a=bot(f)
      assert.deepEqual(f,frames[0])
      assert.deepEqual(bot(f),a)
      assert.deepEqual(shifted(f&&{...f,tick:f.tick+637}),a)
      if(f?.alive){
        assert.ok(Number.isInteger(a.dx)&&Number.isInteger(a.dy))
        assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
      }
      frames=sim.step([a,rival(frames[1])])
      if(frames.some(f=>f&&!f.alive))break
    }
  }
})
test('Striker duels reproduce in both seats',()=>{
  for(const seat of [0,1]){
    const job={seed:300900100,seat,limit:180,policies:[striker(),read('models/prism.json')]}
    assert.deepEqual(duel(job),duel(job))
  }
})
test('Breaker is opt-in and commits on seeing the square Factory body',()=>{
  const control=striker([0,7,7,7,7,2,3,0],{orbit:1.4,gap:435})
  const variant=structuredClone(control)
  variant.striker.breaker={}
  const f={alive:true,tick:0,healthFraction:1,gridX:0,gridY:0,entities:[
    {color:15,x:312,y:0,radius:31,sides:4}
  ]}
  const ordinary=createStriker(control,3000),adapted=createStriker(variant,3000)
  assert.notDeepEqual(ordinary(f),adapted(f))
  assert.equal(adapted(f).dx,1)
  assert.equal(adapted(f).dy,0)
  assert.equal(control.striker.breaker,undefined)
})
test('The Factory-only patch leaves both seats against non-Factory opponents unchanged',()=>{
  const control=striker([0,7,7,7,7,2,3,0],{orbit:1.4,gap:435})
  const variant=structuredClone(control)
  variant.striker.breaker={}
  for(const [seat,name] of ['prism','pioneer'].entries()){
    const rival=read('models/'+name+'.json')
    const run=policy=>duel({seed:309070000,seat,limit:150,stride:15,policies:[policy,rival]})
    assert.deepEqual(run(variant),run(control))
  }
})
test('Late pressure is gated by elapsed frames, observed fire and own health',()=>{
  const control=striker(undefined,{gap:550,orbit:0})
  const policy=structuredClone(control)
  policy.striker.breaker={start:2,health:.4,volley:{gap:80}}
  const bot=createStriker(policy,3000)
  const body={color:15,x:320,y:0,radius:34,sides:1}
  const frame={gridX:0,gridY:0,alive:true,healthFraction:1,entities:[body]}
  assert.equal(bot({...frame,tick:60}).dx,-1)
  assert.equal(bot({...frame,tick:62}).dx,-1)
  const pellet={color:15,x:640,y:290,radius:10,sides:1}
  assert.equal(bot({...frame,tick:63,entities:[body,pellet,{...pellet,y:310}]}).dx,1)
  assert.equal(bot({...frame,tick:64,healthFraction:.3}).dx,-1)
})
