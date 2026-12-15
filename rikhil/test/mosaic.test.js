import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {plan,check} from '../season7/polar/bench.js'
import {panels} from '../season7/mosaic/recipe.js'
import {pilots,target,weights,prior,expectation} from '../season7/mosaic/target.js'
import {digest} from '../season7/matched.js'

test('Mosaic trains against the frozen opponent distribution from the first eight-player game',()=>{
  assert.equal(prior,digest(read('season7/metagame/pilot-policy.json')))
  assert.deepEqual(Object.keys(target),['Juno','Parhelion','Corona'])
  assert.deepEqual(Object.values(weights).map(w=>Math.round(22*w)),[5,4,13])
  const seen=new Set()
  for(const spec of Object.values(panels))for(const q of plan(spec))if(q.seat===0){
    assert.ok(q.seed>=2029700000&&q.seed<2029800000&&!seen.has(q.seed))
    seen.add(q.seed)
  }
  for(const p of Object.values(pilots))assert.equal(typeof createAgent(p,3000),'function')
})

test('The training screen averages within opponents before weighting by probability',()=>{
  const data=read('season7/mosaic/screen.json'),g=check(panels.screen,data)
  assert.equal(data.usage.jobs,576)
  for(const [id,w] of Object.entries(weights)){
    assert.ok(Math.abs(expectation(g.Slow,r=>+(r.enemy===id))-w)<1e-10)
  }
  const value=rows=>expectation(rows,r=>(1+r.result)*.5)
  assert.equal(value(g.Solid).toFixed(4),'0.6184')
  assert.equal(value(g.Parhelion).toFixed(4),'0.5578')
  assert.throws(()=>value(g.Solid.filter(r=>r.enemy!=='Corona')))
})
