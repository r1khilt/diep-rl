import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {createLuff} from '../season7/luff/index.js'
import {combine,panels,Pair,Neural,Core,Vortex} from '../season7/gannet/recipe.js'
import {combine as away,path} from '../season7/gannet/away.js'
import {panels as joined} from '../season7/gannet/fusion.js'
import {roster} from '../season7/gannet/cost.js'
import {Dual5} from '../season7/gyre/paired.js'
import {Rapid5} from '../season7/sundial/speed.js'

test('The learned late decision improves on Pair at full rate across the fixed roster',()=>{
  const c=panels.fixed,q=read('season7/gannet/fixed.json'),g=check(c,q)
  assert.equal(q.usage.jobs,23040)
  const r=table(g.Neural,g.Pair,c.seed,false)
  assert.ok(r.delta.lo>0)
  assert.equal(r.starts,1920)
  assert.deepEqual([r.after.w,r.after.l,r.after.d],[3562,157,121])
  for(const seat of [0,1]){
    const i=g.Neural.findIndex((r,i)=>r.seat===seat&&r.result>g.Pair[i].result)
    assert.ok(i>=0)
    for(const id of ['Neural','Pair'])assert.deepEqual(match(c,g.Neural[i],id),q.records[id][i])
  }
})

test('Changing the camera retains some benefit from the learned late decision',()=>{
  for(const [k,w,l,d] of [['delayed',3615,191,34],['sampled',2934,100,38]]){
    const c=panels[k],q=read('season7/gannet/'+k+'.json'),g=check(c,q)
    const r=table(g.Neural,g.Pair,c.seed,false)
    assert.deepEqual([r.after.w,r.after.l,r.after.d],[w,l,d])
    assert.equal(r.delta.lo>0,k==='sampled')
    const i=g.Neural.findIndex((v,i)=>v.result<g.Pair[i].result)
    assert.ok(i>=0)
    for(const id of ['Neural','Pair'])assert.deepEqual(match(c,g.Neural[i],id),q.records[id][i])
  }
  const c=joined.generalize,q=read('season7/gannet/generalize.json'),g=check(c,q)
  assert.equal(g.Vortex.length,5376)
  assert.deepEqual(q.records.Vortex,q.records.Neural)
  assert.deepEqual(q.records.Pair,q.records.Core)
  assert.ok(table(g.Vortex,g.Rapid5,c.seed,false).delta.lo>0)
})

test('The late decision and the two-tick component can be removed independently',()=>{
  assert.deepEqual(combine(Rapid5),read('models/arc.json'))
  assert.deepEqual(Core,combine(Dual5))
  assert.deepEqual(Neural.pilot.luff,Vortex.pilot.luff)
  assert.equal(Neural.pilot.luff.preserveMirror,true)
  assert.equal(Neural.pilot.luff.forest,undefined)
  for(const [base,full] of [[Core,Vortex],[Pair,Neural]]){
    const {luff,...pilot}=full.pilot
    assert.deepEqual(base,{...full,pilot})
    assert.ok(luff.nets.length>0)
  }
  assert.throws(()=>createLuff({...Neural.pilot.luff,preserveMirror:1},3000,()=>({}),5))
  for(const p of [...Object.values(panels),...Object.values(joined)])assert.ok(plan(p).length>0)
})

test('Primary trials replay real late decisions and protect mirror play',()=>{
  const q=read('season7/gannet/first.json'),g=check(panels.first,q)
  assert.equal(q.usage.jobs,1152)
  const r=table(g.Neural,g.Rapid5,panels.first.seed,false)
  assert.deepEqual([r.after.w,r.after.l,r.after.d],[163,21,8])
  for(const seat of [0,1]){
    const i=g.Neural.findIndex((r,j)=>r.seat===seat&&r.result!==g.Pair[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(panels.first,g.Neural[i],'Neural'),q.records.Neural[i])
  }
  const p=read('season7/gannet/peer.json')
  check(panels.peer,p)
  assert.deepEqual(p.records.Pair,p.records.Gannet)
})

test('Native camera comparison verifies each starting layout across arms',()=>{
  for(const mode of ['native','settled']){
    const {spec,games}=away('sibling',mode,['Rapid5','Pair','Neural','Gannet'])
    assert.equal(games.Neural.length,1248)
    const r=table(games.Neural,games.Pair,spec.seed,false)
    assert.ok(r.delta.lo>0)
    assert.ok(Math.abs(r.delta.mean-.015625)<1e-10)
    const a=away('scout',mode,['Rapid5','Dual5'])
    assert.deepEqual(table(a.games.Dual5,a.games.Rapid5,a.spec.seed).grid,[[4,2,2],[4,10,17],[0,3,6]])
  }
  assert.throws(()=>away('scout','native',['Rapid5','Dual5'],k=>{
    const p=read(path('scout',k))
    if(k==='Dual5')for(const r of p.records[k].slice(0,4))r[3]='ffffffffffffffff'
    return p
  }))
})

test('Every timing pass uses the same delivered frames',()=>{
  const q=read('season7/gannet/cost.json')
  assert.deepEqual(Object.keys(q.results),Object.keys(roster))
  assert.equal(q.frames,8012)
  assert.equal(q.frames,q.streams.reduce((s,g)=>s+g.n,0))
  for(const r of Object.values(q.results)){
    assert.equal(r.cpu.length,7)
    assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[3])
    assert.ok(r.p99>=r.p95&&r.p95>=r.medianWall)
  }
})
