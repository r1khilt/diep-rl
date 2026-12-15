import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {service,shared} from '../season7/kepler/index.js'
import {focus,lineup,panels} from '../season7/zenith/recipe.js'
import {names,playable} from '../season7/zenith/playable.js'
import {accelerate} from '../season7/zenith/quick.js'
import {verify} from '../season7/zenith/benchmark.js'

test('Zenith fixes one legal build for each variant before the game',()=>{
  assert.deepEqual(Object.keys(lineup),names)
  for(const [id,p] of Object.entries(lineup)){
    assert.deepEqual(playable(id,read),p)
    assert.deepEqual(p.build,p.pilot.build)
    assert.equal(p.build.tank,42)
    assert.equal(p.build.stats[4],id.includes('Five')?5:2)
    assert.equal(p.build.stats.reduce((a,b)=>a+b),33)
    assert.equal(typeof createAgent(accelerate(p),3000),'function')
  }
  assert.throws(()=>playable('toString',read))
  assert.throws(()=>createAgent(accelerate(accelerate(lineup.Zenith)),3000))
  assert.throws(()=>createAgent({...accelerate(lineup.Zenith),build:lineup.ZenithFive.build},3000))
  assert.throws(()=>createAgent(accelerate(focus.Strand),3000))
})

test('Zenith uses disjoint seeds in both seats of every schedule',()=>{
  const seen=new Set()
  for(const c of Object.values(panels)){
    const rows=plan(c)
    for(let i=0;i<rows.length;i+=2){
      const row=rows[i]
      assert.equal(row.seat,0)
      assert.deepEqual(rows[i+1],{...row,seat:1})
      assert.ok(!seen.has(row.seed)&&row.seed>=2008000000&&row.seed<2008180000)
      seen.add(row.seed)
    }
  }
  assert.equal(Object.keys(panels.newlines.bench).length,48)
  assert.equal(Object.keys(panels.automatic.bench).length,5)
})

test('Sharing the camera and deferring inference preserves all three action streams',()=>{
  const {Zenith,ZenithFive,ZenithMonte}=lineup
  const tape=streams(['Triplet','GunnerTrapper','AutoTrapper','Strand'],2008193000,focus,focus.Strand,
    ['center','near','lag7','burst'])
  const counts=verify(tape,{Zenith,ZenithFive,ZenithMonte})
  for(const q of Object.values(counts)){
    assert.ok(q.steps>0&&q.skipped>0&&q.frames>q.encoded)
    assert.ok(q.maximum<=32)
  }
  const log=read('season7/zenith/benchmark.json')
  assert.equal(log.cost.frames,24801)
  assert.equal(log.cost.rounds,6)
  for(const [name,q] of Object.entries(log.counts)){
    assert.equal(q.frames,log.cost.frames)
    assert.equal(q.maximum,32)
    for(const arm of [name,name+'Quick']){
      const {cpu,medianCPU,p95,p99}=log.cost.results[arm]
      assert.equal(cpu.length,6)
      assert.ok(p95>0&&p95<=p99&&medianCPU>0)
    }
  }
})

test('Stale or contradictory camera frames fail and discarded prefixes reset exactly',()=>{
  const {odd,even}=lineup.ZenithPlain.pilot.pilot.vega
  const build=shared(3000),a=build(odd,3000),b=build(even,3000),c=build(odd,3000)
  const direct=service(odd,3000)
  assert.throws(()=>build(odd,2100))
  assert.throws(()=>build({...odd,mode:'flat'},3000))
  assert.throws(()=>a.proposal())
  const f={gridX:1,gridY:2,healthFraction:1,entities:[{x:300,y:14,color:15,radius:34,sides:1}]}
  for(let tick=0;tick<100;tick++){
    const row={...f,tick,gridX:tick,entities:tick>38&&tick<65?[]:f.entities}
    direct.observe(row)
    a.observe(row)
    assert.throws(()=>c.proposal())
    assert.throws(()=>b.observe({...row}))
    b.observe(row)
    c.observe(row)
    if(tick===37||tick===57||tick===96||tick===99){
      const project=m=>m.proposal().project?.(17,{x:480,y:95})
      assert.deepEqual(project(a),project(direct))
      assert.deepEqual(project(c),project(direct))
    }
  }
  assert.equal(build.stats().encoded,100)
  assert.equal(build.stats().groups,2)
  assert.equal(build.stats().maximum,32)
  assert.throws(()=>a.observe({...f,tick:97}))
})

test('The full-rate regression is reproducible and confined to the Auto Trappers',()=>{
  const spec=panels.newlines,p=read('season7/zenith/newlines.json'),rows=check(spec,p)
  const diff=rows.Zenith.filter((q,i)=>q.result!==rows.HeliosPress[i].result)
  assert.ok(diff.length>0&&diff.every(q=>q.tank===44))
  const i=rows.Zenith.indexOf(diff[0])
  const accelerated={...spec,players:{Zenith:accelerate(lineup.Zenith)}}
  for(const j of [i&~1,i|1])assert.deepEqual(match(accelerated,rows.Zenith[j],'Zenith'),p.records.Zenith[j])
  for(const k of ['probe','automatic','reactions','timing'])check(panels[k],read('season7/zenith/'+k+'.json'))
})
