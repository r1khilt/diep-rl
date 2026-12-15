import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {createRecovery} from '../season7/recovery/index.js'

const Kestrel=read('models/kestrel.json')
const recovery=read('season7/recovery/local.json')
const build=Kestrel.build
const body={x:430,y:-20,radius:34,sides:1,color:15}
const trap={x:223,y:-530,radius:12,sides:3,color:15}
const round={x:-160,y:-518,radius:33,sides:1,color:15}
const base={dx:1,dy:0,aimX:.25,aimY:0,fire:true}
const frame=(tick,entities=[],healthFraction=1)=>({tick,entities,healthFraction,gridX:0,gridY:0,alive:true})
const wrapper=()=>createRecovery({build,recovery},6000,()=>base)

test('visible body cancels a search and the pilot keeps receiving observations',()=>{
  let calls=0
  const act=createRecovery({build,recovery},6000,()=>{calls++;return base})
  assert.equal(act(frame(0)),base)
  assert.equal(act(frame(578)),base)
  assert.equal(act(frame(580)).dy,-1)
  assert.equal(act(frame(580)).dy,-1)
  assert.equal(act(frame(582,[body])),base)
  assert.equal(act(frame(584,[])),base)
  assert.equal(calls,5)
})

test('motion in grid coordinates locates an offscreen source before the blind scan',()=>{
  const act=wrapper()
  act(frame(0))
  assert.equal(act(frame(194,[round])),base)
  const input=act({...frame(196,[{...round,x:-150,y:-490}]),gridX:4})
  assert.equal(input.dy,-1)
  assert.ok(input.aimY<0)
  assert.equal(act(frame(198,[body])),base)
})

test('a triangle at the top edge leaves a trail, friendly objects do not',()=>{
  const act=wrapper(),control=wrapper()
  for(const [fn,color] of [[act,15],[control,2]]){
    fn(frame(0))
    fn(frame(4,[{...trap,color}]))
  }
  assert.equal(act(frame(196)).dy,-1)
  assert.equal(control(frame(196)),base)
})

test('an orbit requires repeated hazard types, damage and a visible target',()=>{
  const act=wrapper(),big={...round,radius:18},small={...round,radius:8}
  assert.equal(act(frame(0,[body,big],.4)),base)
  assert.equal(act(frame(2,[body,big,small],1)),base)
  assert.equal(act(frame(4,[big,small],.4)),base)
  assert.equal(act(frame(6,[body],.4)),base)
  assert.equal(act(frame(116,[body,big,small],.4)),base)
  const input=act(frame(118,[body],.4))
  assert.notDeepEqual(input,base)
  assert.equal(input.fire,true)
  assert.equal(act(frame(186,[body],.4)),base)
})

test('wrapped Kestrel is invariant to tick origin and preserves ordinary commands',()=>{
  const ref=createAgent(Kestrel,6000)
  const candidate={...Kestrel,recovery}
  const a=createAgent(candidate,6000),b=createAgent(candidate,6000)
  for(const t of [0,2,4,8,12,16,20,28,34,38,42,52,64,70,100,140,180,240,460,640,712,724]){
    const f=frame(t,t<=180?[body]:[])
    const copy=structuredClone(f),input=a(f)
    assert.deepEqual(f,copy)
    assert.deepEqual(input,b({...f,tick:t+1303}))
    assert.deepEqual(input,a(f))
    if(t<=180)assert.deepEqual(input,ref(f))
    assert.ok(Math.max(Math.abs(input.aimX),Math.abs(input.aimY))<=1)
  }
})

test('an observed plume retains the existing offscreen tracker',()=>{
  const act=wrapper(),pellet={...round,radius:8}
  assert.equal(act(frame(0,[pellet])),base)
  assert.equal(act(frame(196,[round])),base)
  assert.equal(act(frame(600)),base)
})

test('trail-only fallback requires a recent trap and suppresses blind and orbit overrides',()=>{
  const narrow=read('season7/recovery/traps.json')
  const act=createRecovery({build,recovery:narrow},6000,()=>base)
  assert.equal(act(frame(0)),base)
  assert.equal(act(frame(430,[trap])),base)
  assert.equal(act(frame(450)).dy,-1)
  assert.equal(act(frame(670)),base)
  assert.equal(act(frame(1280,[round])),base)
  assert.equal(act(frame(1282,[{...round,y:-480}])),base)
  assert.equal(act(frame(1400,[body,{...round,radius:18},{...round,radius:8}],.1)),base)
})
