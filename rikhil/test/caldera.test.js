import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {check,plan,match} from '../season7/polar/bench.js'
import {build} from '../season7/builds.js'
import {digest} from '../season7/matched.js'
import {panels,lineup} from '../season7/caldera/recipe.js'
import {names,playable} from '../season7/caldera/playable.js'
import {createEddyline} from '../season7/eddyline/playable.js'
import {streams} from '../season7/polar/cost.js'

const path=k=>'season7/caldera/'+k+'.json'
const summary=g=>[1,0,-1].map(v=>g.filter(q=>q.result===v).length)
test('Complete Caldera policies retain their pilot build and use separate paired starts',()=>{
  assert.equal(new Set(Object.values(lineup).map(digest)).size,names.length)
  for(const name of names){
    const q=playable(name,read)
    assert.deepEqual(q.build,build(42,[0,7,7,7,2,6,4,0]))
    assert.deepEqual(q.build,q.pilot.build)
    assert.equal(typeof createAgent(q,3000),'function')
  }
  const seen=new Set()
  for(const spec of Object.values(panels))for(const q of plan(spec))if(!q.seat){
    assert.ok(!seen.has(q.seed)&&q.seed>=2029360000&&q.seed<2029420000)
    seen.add(q.seed)
  }
  assert.throws(()=>playable('Bad',read))
})

test('Eddyline over Juno matches the standalone controller and stays dormant in a mirror',()=>{
  const {Juno}=panels.first.players,{Corona}=panels.first.bench
  const {Press}=panels.traps.players
  let uses=0
  for(const {frames,side,enemy} of streams(['Corona','Press'],2029420100,{Corona,Press},Juno,['arena','clean','near'],900)){
    const deploy=createAgent(lineup.EddylineJuno,side),manual=createEddyline(Juno,side,createAgent)
    const baseline=createAgent(Juno,side)
    for(const frame of frames){
      const act=deploy(frame),a=baseline(frame)
      assert.deepEqual(act,manual(frame))
      assert.equal(act,deploy(frame))
      if(enemy==='Press')assert.deepEqual(act,a)
    }
    if(enemy==='Press')assert.equal(deploy.usage(),0)
    else uses+=deploy.usage()
  }
  assert.ok(uses>0)
})

test('Factory gains replay over both Juno forecasts and on separate evolving opponents',()=>{
  for(const key of ['first','other']){
    const spec=panels[key],q=read(path(key)),g=check(spec,q)
    assert.deepEqual(q.records.Juno,q.records.Linear)
    assert.deepEqual(q.records.EddylineJuno,q.records.Caldera)
    assert.deepEqual(summary(g.Juno),key==='first'?[51,1,44]:[54,0,26])
    assert.deepEqual(summary(g.Caldera),key==='first'?[59,0,37]:[58,0,22])
    const i=g.Caldera.findIndex((r,j)=>r.result!==g.Juno[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,g.Caldera[j],'Caldera'),q.records.Caldera[j])
  }
})

test('A three-replica ranking ensemble changes decisions against Auto Trappers',()=>{
  const q=read(path('traps')),spec=panels.traps,g=check(spec,q)
  assert.deepEqual(summary(g.Juno),[83,6,1])
  assert.deepEqual(summary(g.CalderaRank),[89,1,0])
  for(const id of ['Caldera','CalderaRank','CalderaMemory']){
    const i=g[id].findIndex((r,j)=>r.result!==g.Linear[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,g[id][j],id),q.records[id][j])
  }
})

test('The wider Factory panel pairs all seven opponents and isolates the opening',()=>{
  const packet=read(path('counter')),g=check(panels.counter,packet)
  assert.deepEqual(summary(g.Juno),[268,1,151])
  assert.deepEqual(summary(g.CalderaRank),[273,0,147])
  assert.deepEqual(packet.records.CalderaRank,packet.records.EddylineJuno)
  const gate=check(panels.gate,read(path('gate')))
  assert.deepEqual(summary(gate.Linear),[359,16,9])
  assert.deepEqual(summary(gate.CalderaRank),[359,15,10])
})

test('On the larger Auto Trapper rematch the two leading scores tie at different loss rates',()=>{
  const q=read(path('confirm')),g=check(panels.confirm,q)
  assert.deepEqual(summary(g.CalderaMemory),[514,32,14])
  assert.deepEqual(summary(g.CalderaRank),[504,35,21])
  assert.deepEqual(summary(g.Juno),[470,85,5])
  assert.deepEqual(summary(g.Caldera),[507,46,7])
  const i=g.CalderaMemory.findIndex((r,j)=>g.CalderaRank[j].result!==r.result)
  assert.ok(i>=0)
  for(const j of [i&~1,i|1])assert.deepEqual(match(panels.confirm,g.CalderaMemory[j],'CalderaMemory'),q.records.CalderaMemory[j])
})
