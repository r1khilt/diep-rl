import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {digest} from '../season7/matched.js'
import {frozen,verify} from '../season7/flux/archive.js'
import {arms,bench,checkpoint,primary} from '../season7/flux/arena.js'
const q=read('dashboard/s7-flux.json')

test('All 24,192 architecture game records recover the published totals, splits and intervals',()=>{
  const {home,foreign}=verify(q)
  for(const id of arms){
    assert.equal(home[id].length,2880)
    assert.equal(foreign[id].length,1152)
    const r=foreign[id].map(g=>g.result)
    assert.deepEqual(r.slice(0,576),r.slice(576))
    assert.equal(digest(checkpoint(id).model),q.models[id].hash)
  }
  assert.equal(q.stats.all.both.vsControl.mean,0.0125)
  assert.equal(q.stats.held.both.vsControl.starts,120)
  assert.ok(q.stats.held.both.vsControl.lo>0)
  assert.ok(q.stats.all.both.vsControl.lo<0)
  assert.ok(q.stats.all.double.vsBoth.hi<0)
  assert.ok(q.stats.native.both.vsPilot.lo<0)
  assert.equal(q.stats.native.control.vsPilot.starts,24)
})

test('All three final trained policies replay the first test duel from the published weights',()=>{
  for(const id of ['control','both','double']){
    const {result,ticks}=duel({seed:primary.seed,seat:0,condition:'standard',limit:primary.limit,
      policies:[frozen(id),bench.Kestrel]})
    const m=q.models[id]
    assert.equal(result,m.home[0])
    assert.equal(ticks,Math.abs(m.homeTicks[0]))
  }
})

test('Checkpoint swaps, missing outcomes, impossible timeouts and training drift are rejected',()=>{
  for(const edit of [
    a=>a.models.both.hash=a.models.control.hash,a=>a.models.pilot.home.pop(),
    a=>a.models.control.awayTicks[3]=-1,a=>a.models.double.updates[0][2]++,
    a=>a.models.both.usage.jobs--,a=>a.models.double.maxError=1
  ]){
    const copy=structuredClone(q)
    edit(copy)
    assert.throws(()=>verify(copy,false))
  }
})
