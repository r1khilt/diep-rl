import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {panels,lineup} from '../season7/helios/recipe.js'
import {names,playable} from '../season7/helios/playable.js'

test('Helios exposes legal fixed builds with isolated timing and tactics',()=>{
  assert.deepEqual(Object.keys(lineup),names)
  for(const [id,w] of Object.entries(lineup)){
    assert.deepEqual(playable(id,read),w)
    assert.equal(w.build.stats[4],id.endsWith('Five')?5:2)
    assert.equal(w.build.stats.reduce((a,b)=>a+b,0),33)
    assert.deepEqual(w.pilot.build,w.build)
    assert.equal(typeof createAgent(w,3000),'function')
  }
  assert.throws(()=>playable('constructor',read))
  const a=lineup.Helios,h=a.helios
  for(const rule of [{...h,mirror:'both'},{...h,mirror:'monte'},{...h,aim:'invalid'},
    {...h,opponent:'random'},{...h,net:[]},{...h,rim:1},{...h,gaps:0}])
    assert.throws(()=>createAgent({...a,helios:rule},3000))
  assert.throws(()=>createAgent({...a,pilot:a},3000))
  assert.throws(()=>createAgent({...a,build:lineup.HeliosFive.build},3000))
  assert.throws(()=>createAgent(a,0))
})

test('Helios schedules are disjoint and use both seats of each new layout',()=>{
  const seen=new Set()
  for(const spec of Object.values(panels)){
    const tasks=plan(spec)
    for(let i=0;i<tasks.length;i+=2){
      const row=tasks[i]
      assert.equal(row.seat,0)
      assert.deepEqual(tasks[i+1],{...row,seat:1})
      assert.ok(!seen.has(row.seed)&&row.seed>=2007500000&&row.seed<2007670000)
      seen.add(row.seed)
    }
  }
})

test('Regular timing leaves the original pilot in charge against a non-mirror',()=>{
  const c=panels.cadence,q=read('season7/helios/cadence.json')
  const g=check(c,q)
  assert.deepEqual(q.records.Helios,q.records.Strand)
  assert.deepEqual(q.records.HeliosFive,q.records.Lumen)
  for(const id of ['HeliosAlways','HeliosAlwaysFive']){
    const base=id.endsWith('Five')?'Lumen':'Strand'
    const i=g[id].findIndex((v,j)=>v.result!==g[base][j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g[id][i],id),q.records[id][i])
  }
})

test('The irregular policy replays both seats and does not depend on an undeclared opponent label',()=>{
  const c=panels.aim,q=read('season7/helios/aim.json')
  const g=check(c,q)
  assert.deepEqual(q.records.HeliosSilent,q.records.Aster)
  for(const id of ['Helios','HeliosTree']){
    const i=g[id].findIndex((v,j)=>v.result!==g.Aster[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(c,g[id][j],id),q.records[id][j])
  }
})

test('Repeated cameras are idempotent and two-tick aim stays separate from irregular aim',()=>{
  const {bench,players}=panels.aim
  const tape=streams(['Hunter','Triplet'],2007690000,bench,players.Aster,['lag7','loss'])
  let changed=0
  for(const {mode,side,frames} of tape){
    const act=createAgent(lineup.HeliosTree,side)
    for(const f of frames){
      const a=act(f)
      assert.deepEqual(act(f),a)
    }
    const trace=act.trace()
    if(mode==='lag7')assert.equal(trace.corrections,0)
    else changed+=trace.corrections
    assert.equal(trace.pressure,0)
  }
  assert.ok(changed>0)
})
