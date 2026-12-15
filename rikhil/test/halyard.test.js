import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {tactic} from '../season7/sextant/index.js'
import {best} from '../season7/sextant/network.js'
import {review,path} from '../season7/halyard/freeze.js'
import {readings,compileHalyard} from '../season7/halyard/network.js'
import {panels} from '../season7/halyard/recipe.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {recipe} from '../season7/polar/experiment.js'

const get=k=>read(path(k))
const fits=Object.fromEntries(readings.map(k=>[k,get(k)]))
const scale=read('season7/sextant/scale.json'),dev=read('season7/sextant/scale-dev.json')
test('Halyard reproduces torch decisions and the matched advantage over each control',()=>{
  const result=review(fits,scale,dev)
  assert.deepEqual(result,get('results'))
  assert.equal(result.depth.w,3270)
  assert.equal(result.skip.w,3262)
  assert.equal(result.gru.w,3267)
  assert.ok(result.skip.delta.lo<0&&result.skip.delta.hi>0&&result.gru.delta.lo<0)
  assert.deepEqual(fits.depth.config.hashes,scale.out.setup.sha256)
})
test('Halyard filters padding, respects entity permutations and rejects malformed inputs',()=>{
  const f=compileHalyard(fits.depth.actor)
  const input=dev.history.find(h=>h&&h.some(([,q])=>q.length>=3))
  const reversed=input.map(([s,t])=>[s,t.toReversed()])
  const old=structuredClone(input)
  const q=f(input)
  assert.ok(f(reversed).every((u,i)=>Math.abs(u-q[i])<1e-10))
  assert.ok(Math.abs(q.reduce((a,b)=>a+b))<1e-10)
  const single=[[input.at(-1)[0],[]]]
  assert.ok(f(single).every(Number.isFinite))
  const choose=tactic(fits.depth.actor)
  assert.equal(choose(input),best(q))
  assert.equal(choose(single),best(f(single)))
  assert.equal(choose(input),best(q))
  assert.deepEqual(input,old)
  for(const h of [[],Array(9).fill(single[0]),[[[],[]]],[[single[0][0],[[NaN]]]]])assert.throws(()=>f(h))
  assert.throws(()=>compileHalyard({reading:'x',nets:[]}))
  assert.throws(()=>compileHalyard({reading:'depth',nets:fits.skip.actor.nets}))
})
test('Depth attention with zero queries exactly recovers the uniform control at identical weights',()=>{
  const net=fits.depth.actor.nets[0],keys=net.keys.map(v=>v.map(()=>0))
  assert.ok(net.keys.every(q=>q.some(x=>Math.abs(x)>1e-4)))
  const fixed=compileHalyard({reading:'uniform',nets:[net]})
  const zero=compileHalyard({reading:'depth',nets:[{...net,keys}]})
  const learned=compileHalyard({reading:'depth',nets:[net]})
  const t=dev.history.find(h=>h&&h.length===8)
  assert.deepEqual(fixed(t),zero(t))
  assert.ok(learned(t).some((v,i)=>Math.abs(v-fixed(t)[i])>.001))
})
test('All timings cover the same decisions and checksums as the fitted policies',()=>{
  const times=get('latency')
  assert.equal(times.input,digest(dev.history))
  assert.equal(times.n,3528)
  for(const [name,q] of Object.entries(times.records)){
    assert.equal(q.hash,name==='gru'?digest(scale.actors.full):fits[name].hash)
    assert.equal(q.cpu.length,7)
    assert.equal(q.medianCPU,q.cpu.toSorted((a,b)=>a-b)[3])
    assert.ok(q.medianCPU>0&&q.p95>=q.medianWall)
    if(name!=='gru')assert.equal(q.checksum,fits[name].choices.reduce((a,b)=>a+b))
  }
})
test('The Halyard confirmation panels have independent starts and match inference on both seats',()=>{
  const starts=new Set()
  for(const [key,c] of Object.entries(panels)){
    for(const q of plan(c))if(!q.seat){
      assert.ok(!starts.has(q.seed))
      starts.add(q.seed)
    }
    const spec=recipe('halyard',panels,key,90)
    assert.equal(spec.total,plan(c).length*Object.keys(c.players).length)
    for(const p of Object.values(c.players))assert.equal(p.sextant.requireNarrow,'offset')
  }
  const c=panels.smoke,raw=get('smoke')
  assert.equal(raw.usage.jobs,112)
  check(c,raw)
  const jobs=plan(c)
  for(const id of Object.keys(c.players))for(const i of [0,1,jobs.length-2,jobs.length-1])
    assert.deepEqual(match(c,jobs[i],id),raw.records[id][i])
})

import {data as study,comparison} from '../season7/halyard/report.js'
test('Fresh transformer comparisons use whole matches with the same pilot and exposed histories',()=>{
  const q=read('dashboard/s7-halyard.json'),ids=Object.keys(q.tests).filter(id=>id!=='development')
  assert.deepEqual(q,study(ids))
  const main=q.tests.main
  assert.equal(main.games,4480)
  assert.equal(main.rivals,28)
  assert.equal(main.summary.GRU.w,4228)
  assert.equal(main.summary.Depth.w,4225)
  assert.equal(main.summary.GRU.changed,67)
  assert.ok(main.summary.GRU.compared.lo<0&&main.summary.GRU.compared.hi>0)
  for(const id of ids){
    const c=panels[id],jobs=plan(c),raw=get(id)
    const first=raw.records.GRU.findIndex((row,i)=>row[0]!==raw.records.Depth[i][0])
    assert.ok(first>=0)
    for(const i of [first,first^1])for(const key of ['GRU','Depth'])
      assert.deepEqual(match(c,jobs[i],key),raw.records[key][i])
    raw.records.Depth.pop()
    assert.throws(()=>comparison(c,raw))
  }
})
