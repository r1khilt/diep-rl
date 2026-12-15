import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {Arc,verify} from '../season7/arc/release.js'
import {compare} from '../season7/arc/compare.js'
import {unpack,schedules} from '../season7/arc/away.js'
import {score} from '../dashboard/study-score.js'

test('The published actor is the selected Arc, with the original legal build',()=>{
  assert.deepEqual(read('models/arc.json'),verify())
  assert.equal(digest(Arc),'17d3aede66e2bc39ca97d83ba17b091524b5e58189b5eacc63ff351c0584f27e')
  assert.throws(()=>createAgent({...Arc,pilot:Arc},3000),/Arc pilot/)
  assert.throws(()=>createAgent({...Arc,build:read('models/haven2.json').build},3000),/Arc pilot/)
  const {spec,games}=compare('novel')
  const k=games.Arc.findIndex((x,i)=>x.result!==games.Rapid5[i].result)
  assert.ok(k>=0)
  for(const j of [k,k^1]){
    const g=games.Arc[j]
    assert.deepEqual(match(spec,g,'Arc').slice(0,2),[g.result,g.ticks])
  }
})
test('Dashboard preserves the interleaved two-seat groups and the component controls',()=>{
  const studies=read('dashboard/studies.json')
  for(const k of ['repeat','novel','stock','ablate']){
    const {spec,games,step}=compare(k)
    assert.equal(step,spec.conditions.length*32)
    const s=studies['arc'+k]
    assert.deepEqual(s.players,Object.keys(spec.players))
    assert.equal(s.hash,digest(spec))
    for(const id of Object.keys(games).slice(1)){
      const x=score(s,id,'Rapid5'),q=table(games[id],games.Rapid5,spec.seed,false)
      assert.deepEqual(x.grid,q.grid)
      assert.equal(x.starts,q.starts)
      assert.ok(Math.abs(x.delta-q.delta.mean)<1e-10)
    }
  }
})
test('Sibling Rocketeer gains use distinct starts and no outcome changes on other classes',()=>{
  const all=new Set()
  for(const k of ['sibling','other']){
    const {spec,games}=unpack(k,'native')
    assert.equal(digest(spec.players.Arc),digest(Arc))
    assert.equal(games.Arc.length,schedules[k].n*Object.keys(spec.bench).length*2)
    for(const {seat,seed} of games.Arc)if(!seat){
      assert.ok(!all.has(seed));all.add(seed)
    }
    const q=table(games.Arc,games.Rapid5,spec.seed,false)
    if(k==='sibling'){
      assert.deepEqual(q.grid,[[1,0,21],[0,0,2],[3,0,261]])
      assert.ok(q.delta.lo>.03)
    }else assert.deepEqual(games.Arc,games.Rapid5)
    const broken=read('season7/arc/'+k+'.json')
    broken.records.Arc[1][3]='bad'
    assert.throws(()=>unpack(k,'settled',broken))
  }
})
