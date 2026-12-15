import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraLink} from '../arena/link.js'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {check,modes,plan,match,encode} from '../season7/polar/bench.js'
import {delayed} from '../season7/tern/feeds.js'
import {panels,compare,Petrel,Tern,Frozen,Vortex,wrap} from '../season7/tern/panel.js'
import {study} from '../season7/petrel/study.js'

test('The arena samples and encodes before delay, with a new queue at respawn',()=>{
  for(const [stride,delay] of [[1,0],[2,0],[2,1],[2,5]]){
    const link=cameraLink(stride,delay),captures=[],sends=[]
    for(let t=0;t<10;t++)link(t,()=>{
      captures.push(t)
      return [Uint8Array.of(t,1),Uint8Array.of(t,2)]
    },b=>sends.push([t,...b]))
    assert.deepEqual(captures,Array.from({length:10/stride},(_,i)=>i*stride))
    assert.deepEqual(sends,captures.filter(t=>t+delay<10).flatMap(t=>[[t+delay,t,1],[t+delay,t,2]]))
    assert.throws(()=>link(9))
    cameraLink(stride,delay)(0,()=>[],()=>assert.fail('leaked packet across rounds'))
  }
  assert.throws(()=>cameraLink(0,1))
  assert.throws(()=>cameraLink(1,-1))
})
test('Additional delays are opt-in and every start is paired without reusing any training layouts',()=>{
  assert.equal(Object.keys(modes).length,14)
  for(const k of Object.keys(delayed))assert.ok(!Object.hasOwn(modes,k))
  const seen=new Set()
  for(const c of Object.values(panels)){
    const pairs=plan(c)
    for(let i=0;i<pairs.length;i+=2){
      const {seed}=pairs[i]
      assert.ok(seed>=1769700000&&seed<1769750000&&!seen.has(seed))
      seen.add(seed)
      assert.deepEqual({...pairs[i],seat:1},pairs[i+1])
    }
  }
  assert.throws(()=>plan({...panels.timing,conditions:['lag11']}))
  assert.throws(()=>wrap('Other'))
  assert.throws(()=>createAgent({...Tern,build:{tank:42,stats:[7]}},3000))
  assert.throws(()=>createAgent({...Tern,petrel:'unknown'},3000))
  assert.throws(()=>createAgent({...Petrel,pilot:Petrel},3000))
})
test('Delayed registry plays the recorded standalone controls in both seats',()=>{
  for(const k of ['odd','unfamiliar']){
    const {spec,games}=study(k)
    const c={...spec,players:{Vortex,Frozen,Petrel}}
    for(const seat of [0,1]){
      const i=games.Petrel.findIndex((q,i)=>q.seat===seat&&q.result!==games.Vortex[i].result)
      assert.ok(i>=0)
      for(const id in c.players)assert.deepEqual(match(c,games[id][i],id),encode(games[id][i]))
    }
  }
})
test('Tern keeps the frozen build and changes the timing of a late decision',()=>{
  const c=panels.timing,q=read('season7/tern/timing.json'),g=check(c,q)
  const r=compare('timing')
  assert.equal(q.usage.jobs,480)
  assert.deepEqual(r.Tern.grid,[[21,0,27],[0,0,0],[2,0,30]])
  assert.equal(r.Early.after.w,59)
  assert.equal(r.Frozen.after.w,50)
  assert.equal(r.Petrel.after.w,44)
  for(const seat of [0,1]){
    const i=g.Tern.findIndex((q,i)=>q.seat===seat&&q.result!==g.Petrel[i].result)
    assert.ok(i>=0)
    for(const id of ['Petrel','Tern']){
      assert.deepEqual(c.players[id].pilot,read('models/vortex.json'))
      assert.deepEqual(match(c,g[id][i],id),q.records[id][i])
    }
  }
})
