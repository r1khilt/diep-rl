import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../../../season6/common.js'
import {createAgent} from '../../../season4/agents.js'
import {duelWorker} from '../../../sim/episode.js'
import {opponents} from '../../league.js'
import {clock,nextGroup} from './clock.js'

const seed=958200000
const Quest={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush,
  transfer:{...read('season7/transfer/local.json'),after:420}}
const Sync={...Quest,transfer:{...Quest.transfer,latency:read('season7/transfer/latency/local.json')}}

test('center timing locates upcoming groups using elapsed observation ticks',()=>{
  const c=clock()
  for(let t=0;t<6;t++){
    assert.equal(c.observe(t,0,0,[]),undefined)
    c.remember(t,0,0,{fire:true,aimX:.5,aimY:0})
  }
  const s=c.observe(6,0,0,[{x:62,y:0,radius:14}])
  assert.deepEqual(s,{delay:6,offset:6})
  for(const [i,t] of [16,19,22,24,27,30].entries())
    assert.equal(nextGroup(t,s.offset,s.delay),i)
})

test('paired pellets can recover a missed center and shifted frame origins do not matter',()=>{
  const c=clock()
  for(let t=0;t<9;t++){
    if(t===6)continue
    c.observe(t,0,0,[])
    c.remember(t,0,0,{fire:true,aimX:t===3?.5:0,aimY:t===3?0:1})
  }
  const s=c.observe(9,0,0,[{x:57,y:-15,radius:10},{x:57,y:15,radius:10}])
  assert.deepEqual(s,{delay:6,offset:6})
})

test('actual camera replays retain exact clean and two-tick decisions in both seats',()=>{
  const make=duelWorker(),bench=[read('season7/citadel/local.json'),opponents.Rocketeer]
  for(const e of bench)for(const seat of [0,1])for(const inputTicks of [0,2,4]){
    const players=seat?[e,Quest]:[Quest,e]
    const sim=make({seed,side:3000,inputTicks},'center',players.map(w=>w.build))
    const bots=players.map(w=>createAgent(w,3000))
    const actor=createAgent(Sync,3000),shifted=createAgent(Sync,3000)
    let frames=sim.observe(),different=0
    for(let t=0;t<200&&frames.every(f=>f.alive);t++){
      const f=frames[seat],actions=bots.map((bot,i)=>bot(frames[i]))
      const a=actor(f)
      assert.deepEqual(actor(f),a)
      assert.deepEqual(shifted({...f,tick:t+1787}),a)
      if(inputTicks<4)assert.deepEqual(a,actions[seat])
      if(a.aimX!==actions[seat].aimX||a.aimY!==actions[seat].aimY)different++
      frames=sim.step(actions)
    }
    if(inputTicks===4)assert.ok(different>0)
  }
})

test('one clean camera replay for every legal opponent build retains wrapped decisions',async()=>{
  const {legal,preset}=await import('../../builds.js')
  const make=duelWorker()
  for(const tank of legal){
    const foe={build:preset(tank),pilot:{}}
    const sim=make({seed:seed+100+tank,side:3000},'center',[Quest.build,foe.build])
    const ref=createAgent(Quest,3000),actor=createAgent(Sync,3000),rival=createAgent(foe,3000)
    let f=sim.observe()
    for(let t=0;t<96&&f.every(g=>g.alive);t++){
      const input=ref(f[0])
      assert.deepEqual(actor(f[0]),input,'opponent '+tank+' tick '+t)
      f=sim.step([input,rival(f[1])])
    }
  }
})
