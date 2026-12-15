import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {modes,recipe,players,bench,Squall,Still} from '../season7/squall/recipe.js'
import {build} from '../season7/builds.js'
import {stress} from '../season7/transfer/stress.js'
test('Squall changes only the selected drone correction on a frozen Tempest and Lee pilot',()=>{
  assert.deepEqual(read('models/squall.json'),Squall)
  const {lee,...rest}=Squall
  assert.deepEqual(rest,players.Tempest)
  assert.deepEqual(lee,read('season7/lee/noisy/candidate.json').lee)
  assert.deepEqual({...Still.lee.swarm,variable:lee.swarm.variable},lee.swarm)
  assert.deepEqual(Still.lee.heavy,lee.heavy)
})
test('Ten comparable timing panels have the same roster, both seats and the same 48 starts',()=>{
  assert.equal(modes.length,10)
  let n=0
  for(const m of modes){
    const q=recipe(m)
    assert.deepEqual([q.seed,q.count,q.limit],[959800000,48,1500])
    assert.deepEqual(Object.keys(q.profiles),[m])
    assert.equal(Object.keys(q.bench).length,16)
    for(const actor of [...Object.values(q.players),...Object.values(q.bench)])
      assert.deepEqual(build(actor.build.tank,actor.build.stats),actor.build)
    n+=Object.keys(q.players).length*Object.keys(q.bench).length*q.conditions.length*2*q.count
  }
  assert.equal(n,122880)
  assert.throws(()=>recipe('absent'))
})
test('The clean control preserves the same trajectories against both intended targets',()=>{
  for(const enemy of [bench.Maple,bench.Orbit])for(const seat of [0,1]){
    const run=actor=>stress({seed:959793110,seat,policies:[actor,enemy],limit:360})
    assert.deepEqual(run(Squall),run(players.Tidal))
  }
})
