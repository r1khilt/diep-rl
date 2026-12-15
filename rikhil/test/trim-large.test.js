import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {fits,roster,spec,transplant} from '../season7/gannet/trim.js'
import {Vortex} from '../season7/gannet/recipe.js'
import {verify} from '../season7/expectile/archive.js'

test('Offline actor, imitation and relative probability fits share the larger Trim corpus',()=>{
  const {counts,arms,probes,worst}=verify('trimlarge')
  assert.deepEqual(counts,fits().counts)
  assert.equal(probes,188)
  assert.ok(worst<1e-6)
  const actors=roster('implicit')
  for(const k of ['IQL','Clone','Ratio','Limited'])assert.deepEqual(actors[k],transplant(arms[k]))
  assert.equal(actors.Ratio.pilot.trim.nets.length,4)
  assert.equal(actors.Limited.pilot.trim.margin,.1)
})

test('Sixteen Trim fits share their training groups and match the exported JavaScript',()=>{
  const seen=new Set()
  for(const [k,a,r] of [['both',true,true],['mlp',false,false],['attention',true,false],['gru',false,true]]){
    const {counts,summary,arms}=fits(k)
    assert.deepEqual(counts,{jobs:104061,ticks:52989081,decisions:447134,active:25471,informative:9104})
    assert.equal(summary.count,188)
    assert.ok(summary.worst<1e-6)
    for(const arm of Object.values(arms))for(const net of arm.nets){
      assert.deepEqual([net.attention,net.recurrent],[a,r])
      const h=digest(net)
      assert.ok(!seen.has(h))
      seen.add(h)
    }
  }
  assert.equal(seen.size,16)
})

test('Vortex transfer changes only the learned action selector, preserving gate and timing',()=>{
  const {gate,warm,...original}=Vortex.pilot.trim
  assert.deepEqual(transplant(original),Vortex)
  const candidates=roster('architecture')
  assert.equal(Object.keys(candidates).length,9)
  for(const w of Object.values(candidates)){
    assert.equal(w.pilot.trim.gate,gate)
    assert.equal(w.pilot.trim.warm,warm)
    assert.equal(w.pilot.trim.stride,original.stride)
    assert.deepEqual({...w,pilot:{...w.pilot,trim:Vortex.pilot.trim}},Vortex)
  }
  assert.throws(()=>transplant({...original,warm:144}))
  assert.throws(()=>transplant({...original,stride:64}))
})

test('The larger Trim pilot changes actual outcomes on both seats of paired starts',()=>{
  const c=spec('larger'),q=read('season7/gannet/larger.json'),g=check(c,q)
  assert.deepEqual([q.usage.jobs,q.usage.ticks],[640,367973])
  const a=table(g.Large,g.Vortex,c.seed,false)
  assert.deepEqual(a.grid,[[2,0,2],[0,0,2],[1,6,115]])
  for(const id of ['Large','Monte','Margin']){
    const r=table(g[id],g.Vortex,c.seed,false)
    assert.ok(r.delta.lo<0&&r.delta.hi>0)
  }
  for(const seat of [0,1]){
    const i=g.Large.findIndex((r,j)=>r.seat===seat&&r.result!==g.Vortex[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g.Large[i],'Large'),q.records.Large[i])
  }
})
