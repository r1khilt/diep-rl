import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,match} from '../season7/polar/bench.js'
import {Equinox,Solstice,Halo,Trap,targets,roster,trialsByName,pair} from '../season7/equinox/recipe.js'
import {snapshot} from '../season7/equinox/publish.js'
import {analyze} from '../season7/equinox/report.js'
import {evaluate} from '../season7/equinox/away.js'
const primary=read('season7/equinox/first.json')
const second=read('season7/equinox/away.json')
const cost=read('season7/equinox/cost.json')

test('Equinox preserves the tested pilot and the two independent specialists',()=>{
  assert.equal(digest(Equinox),'55c8e1c8f4d8756bd45ee74bbfd93221cbde9ab94caa04b560569dd263ec307d')
  assert.deepEqual(read('models/equinox.json'),Equinox)
  assert.deepEqual(read('models/solstice.json'),Solstice)
  const {haloaim,surgeTrap,...pilot}=Equinox
  assert.deepEqual(pilot,Solstice)
  assert.deepEqual({...pilot,haloaim},Halo)
  assert.deepEqual({...pilot,surgeTrap},Trap)
  assert.deepEqual(haloaim,{...read('season7/haloaim/fit.json').selected,cadence:true})
  assert.deepEqual(surgeTrap.Auto,read('season7/surge/auto0.json').config.Auto)
  assert.deepEqual(surgeTrap.Gunner,read('season7/surge/gunner2.json').config.Gunner)
  const q=trialsByName.ablation,jobs=plan(q)
  for(const enemy of targets){
    const i=jobs.findIndex(g=>g.enemy===enemy&&g.condition==='burst')
    assert.ok(i>=0)
    for(const id of Object.keys(q.players)){
      const out=match(q,jobs[i],id)
      assert.deepEqual(out.slice(0,3),primary.ablation.records[id][i].slice(0,3))
    }
  }
})
test('Equinox studies have disjoint starts and changed rival weights',()=>{
  const seeds=new Set(),opponents=new Set(Object.values(roster).map(digest))
  for(const [k,q] of Object.entries(trialsByName)){
    for(const g of plan(q))if(!g.seat){
      assert.ok(!seeds.has(g.seed))
      seeds.add(g.seed)
    }
    if(['changes','repeat'].includes(k))for(const w of Object.values(q.bench)){
      assert.ok(!opponents.has(digest(w)))
      opponents.add(digest(w))
    }
  }
  assert.ok(pair.seed>Math.max(...seeds))
  for(const [k,w] of Object.entries(pair.bench))if(!targets.includes(k)){
    assert.ok(!opponents.has(digest(w)))
    opponents.add(digest(w))
  }
})
test('12,288 recorded duels reconstruct scores, uncertainty and the dashboard',()=>{
  const out=snapshot(primary,second,cost)
  assert.deepEqual(out,read('dashboard/s7-equinox.json'))
  assert.deepEqual(out.usage,{jobs:12288,ticks:4735711})
  const {ablation,changes,native,settled}=out.reports
  const record=q=>[q.candidate.w,q.candidate.l,q.candidate.d,q.delta.starts]
  assert.deepEqual(record(ablation.all),[633,122,13,384])
  assert.deepEqual(record(changes.all),[1955,330,19,1152])
  assert.deepEqual(record(native.all),[877,275,0,576])
  assert.deepEqual(settled.all,native.all)
  assert.ok(ablation.arms.Trap.single.delta.lo>0&&ablation.arms.Halo.single.delta.lo>0)
  assert.ok(changes.all.delta.lo>.21&&changes.all.delta.hi<.26)
  assert.ok(native.all.delta.lo>.039&&native.all.delta.hi<.074)
  for(const k of targets)assert.ok(changes.byClass[roster[k].build.tank].delta.mean>0)
  for(const k of ['Hunter','Predator'])assert.equal(native.byClass[roster[k].build.tank].delta.mean,0)
})
test('mismatched models, games, seats and secondary layouts are rejected',()=>{
  const q=structuredClone(primary.changes)
  assert.throws(()=>analyze('ablation',q))
  q.done=false
  assert.throws(()=>analyze('changes',q))
  q.done=true
  q.usage.ticks++
  assert.throws(()=>analyze('changes',q))
  q.usage.ticks--
  q.records.Equinox.pop()
  assert.throws(()=>analyze('changes',q))
  const bad=structuredClone(second)
  bad.records.Equinox[2][3]='0000000000000000'
  assert.throws(()=>evaluate(bad))
})
test('Equinox timing compares the same 32 clips and gives each policy eight passes',()=>{
  assert.equal(cost.frames,6786)
  assert.equal(cost.streams.length,32)
  assert.equal(cost.streams.reduce((sum,q)=>sum+q.n,0),cost.frames)
  for(const id of Object.keys(trialsByName.ablation.players)){
    const v=cost.results[id]
    assert.equal(v.cpu.length,8)
    assert.equal(v.medianCPU,v.cpu.toSorted((a,b)=>a-b)[4])
    assert.ok(v.p99>=v.p95&&v.p95>=v.medianWall&&v.medianCPU>0)
  }
})
test('Sidereal adds just the trained CompassAim pilot on 1,920 new layouts',async()=>{
  const {Sidereal,spec,analyze}=await import('../season7/equinox/sidereal.js')
  const {compassAim,...base}=Sidereal
  assert.deepEqual(compassAim,read('season7/compassaim/pilot.json').model)
  assert.deepEqual(base,Equinox)
  const q=read('season7/equinox/sidereal.json')
  assert.equal(q.usage.jobs,7680)
  const {candidate,reference,delta}=analyze(q).classes
  assert.deepEqual([candidate.w,candidate.l,candidate.d],[3683,79,78])
  assert.deepEqual([reference.w,reference.l,reference.d],[3652,105,83])
  assert.ok(delta.lo>.003&&delta.hi<.012)
  assert.equal(delta.starts,1920)
  for(const [k,v] of Object.entries(spec.bench))assert.notDeepEqual(v,roster[k])
})
test('new study ledger counts completed simulations once, excluding repeated model fits',()=>{
  const {runs}=read('dashboard/s7-progress.json')
  const total=prefix=>runs.filter(r=>r.id.startsWith(prefix)).reduce((s,r)=>[s[0]+r.jobs,s[1]+r.ticks],[0,0])
  assert.deepEqual(total('haloaim-'),[11200,3178023])
  assert.deepEqual(total('prismshift-'),[4928,6220975])
  for(const [id,jobs] of Object.entries({'compassaim-train':3802,'compassaim-dev':1886,'compassaim-test':3784,
    'compassaim-sibling':2400,'equinox-sidereal':7680,'equinox-away':4608,'surge-gunner2':1792})){
    assert.equal(runs.find(q=>q.id===id).jobs,jobs)
  }
})

test('Sidereal wider field keeps the original controls and does not establish a clear advantage',async()=>{
  const {report,design}=await import('../season7/equinox/general.js')
  const packet=read('season7/equinox/general.json')
  const q=report(packet)
  assert.equal(packet.usage.jobs,5504)
  assert.deepEqual(design.bench,roster)
  assert.equal(Object.keys(q.byClass).length,43)
  assert.equal(q.all.changes,42)
  assert.equal(q.all.delta.starts,1376)
  assert.ok(q.all.delta.lo<0&&q.all.delta.hi>0)
  assert.equal(q.all.candidate.w,2395)
  assert.equal(q.all.control.w,2393)
})
