import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {trials,Solstice,Facets,Center} from '../season7/solstice/recipe.js'
import {summarize} from '../season7/solstice/archive.js'
import {reconstruct} from '../season7/solstice/primary.js'
import {analyze as polar} from '../season7/polar/report.js'
import {main,Polar} from '../season7/polar/recipe.js'
import {plan,match} from '../season7/polar/bench.js'
import {report as lens} from '../season7/lens/compare.js'
import {audit} from '../season7/focus/medium.js'
import {digest} from '../season7/matched.js'

const packets=read('season7/solstice/primary.json')
test('Solstice and Facets retain the exact tested pilot and deployed wrapper order',()=>{
  assert.equal(digest(Solstice),'aa5580909710d1b6b262aa4a73e3e3b1b99a92717f42100cba16a8fb9c0675de')
  assert.equal(digest(Facets),'8c299e9d1a6d563b4ab0532110a4a0e162bba4646109dff3367280110598bdbe')
  assert.deepEqual(read('models/solstice.json'),Solstice)
  assert.deepEqual(read('models/facets.json'),Facets)
  const {glint,facets,...base}=Facets
  assert.deepEqual(base,Polar)
  assert.deepEqual({...base,glint},Solstice)
  assert.deepEqual({...base,glint:{mode:'coast',steer:false}},Center)
  assert.throws(()=>createAgent({...base,facets},3000))
  const first=plan(trials[0])[0]
  for(const id of Object.keys(trials[0].players)){
    const run=match(trials[0],first,id)
    assert.deepEqual(run.slice(0,3),packets[0].records[id][0].slice(0,3))
  }
})
test('all 43 classes, paired seats, conditions and the partial control panel reconstruct',()=>{
  const data=reconstruct(packets)
  assert.deepEqual(data,read('dashboard/s7-classes.json'))
  assert.deepEqual(data.usage,{jobs:35712,ticks:13965605})
  const {Solstice:s,Facets:f,Polar:p}=data.rows.all.total
  assert.deepEqual([s,f,p].map(x=>[x.score.w,x.score.l,x.score.d]),[[8143,1329,384],[7729,1761,366],[6864,2627,365]])
  assert.equal(s.Polar.starts,4928)
  assert.ok(s.Polar.lo>.073&&s.Facets.lo>.032)
  assert.ok(data.control.Solstice.Center.hi<-.015)
  for(const condition of data.conditions){
    const {total,byEnemy}=data.rows[condition]
    assert.equal(Object.keys(byEnemy).length,43)
    for(const [i,k] of ['Polar','Facets','Solstice'].entries()){
      const row=Object.values(byEnemy).map(r=>r[i])
      const mean=row.reduce((v,[w,l,d])=>v+(w+d/2)/(w+l+d),0)/43
      assert.ok(Math.abs(mean-total[k].score.mean)<1e-12)
    }
  }
  const bad=structuredClone(packets)
  bad[0].done=false
  assert.throws(()=>reconstruct(bad))
  bad[0].done=true
  bad[0].records.Polar[2][0]=99
  assert.throws(()=>reconstruct(bad))
  assert.throws(()=>reconstruct(packets.toReversed()))
})
test('separate camera schedules, start hashes and shot timings are independently checkable',()=>{
  const packets=read('season7/solstice/paired.json')
  const data=summarize(packets)
  assert.deepEqual(data,read('dashboard/s7-cameras.json'))
  assert.equal(Object.values(data).reduce((s,v)=>s+v.jobs,0),9216)
  assert.equal(data.Facets.native.classes.delta.starts,480)
  assert.ok(data.Solstice.native.classes.delta.lo>0)
  packets.Facets.records.Polar[1][3]='0000000000000000'
  assert.throws(()=>summarize(packets))
  const q=read('season7/solstice/cost.json')
  assert.equal(q.frames,q.streams.reduce((s,v)=>s+v.n,0))
  for(const value of Object.values(q.results)){
    assert.equal(value.cpu.length,q.rounds)
    assert.equal(value.medianCPU,value.cpu.toSorted((a,b)=>a-b)[q.rounds>>1])
    assert.ok(value.p99>=value.p95&&value.p95>=value.medianWall&&value.medianWall>0)
  }
})
test('frozen Polar, Lens and Orbitals comparisons keep separate schedules and controls',()=>{
  const p=polar(main,read('season7/polar/paired.json'))
  assert.equal(p.classes.delta.starts,5120)
  assert.ok(p.classes.delta.lo>.032&&p.classes.delta.hi<.039)
  const l=lens(read('season7/lens/paired.json')).streams.opponents.delta
  assert.ok(l.lo<0&&l.hi>0)
  const focus=read('season7/focus/medium.json')
  const q=audit(focus)
  assert.ok(q.Intercept.gain.lo>0&&q.NoAction.gain.lo<0)
  focus.usage.jobs--
  assert.throws(()=>audit(focus))
})

test('the motion-only lead is unresolved on changed rivals and new layouts',async()=>{
  const {analyze,fresh}=await import('../season7/solstice/transfer.js')
  const data=read('season7/solstice/transfer.json')
  const rows=analyze(data).classes
  assert.equal(rows.delta.starts,1920)
  assert.equal(rows.candidate.w,3319)
  assert.equal(rows.reference.w,3376)
  assert.ok(rows.delta.lo<0&&rows.delta.hi>0)
  assert.equal(Object.keys(fresh.bench).length,15)
  const original=Object.assign({},...trials.map(t=>t.bench))
  for(const [k,q] of Object.entries(fresh.bench))assert.notDeepEqual(q,original[k])
})
test('published progress counts the archived schedules once and keeps prefixes distinct',()=>{
  const {runs,games,ticks}=read('dashboard/s7-progress.json')
  const ids=new Map(runs.map(q=>[q.id,q]))
  assert.equal(ids.size,runs.length)
  assert.equal(games,runs.reduce((n,q)=>n+q.jobs,0))
  assert.equal(ticks,runs.reduce((n,q)=>n+q.ticks,0))
  for(const [i,r] of packets.entries())assert.equal(ids.get('solstice-test-'+i).jobs,r.usage.jobs)
  for(const key of ['polar','solstice','facets'])assert.equal(ids.get('clash-'+key).jobs,4000)
  assert.equal(ids.get('solstice-transfer').jobs,7680)
  for(const key of ids.keys())if(key.endsWith('-partial'))assert.ok(!ids.has(key.slice(0,-8)))
})
test('the independent second-simulator motion study reuses each layout across cameras only',async()=>{
  const {replica,evaluate}=await import('../season7/solstice/replica.js')
  const {fresh}=await import('../season7/solstice/transfer.js')
  const packet=read('season7/solstice/replica.json')
  assert.equal(packet.usage.jobs,4800)
  assert.ok(replica.seed>plan(fresh).at(-1).seed)
  const r=evaluate(packet)
  for(const mode of ['native','settled']){
    assert.equal(r[mode].classes.delta.starts,600)
    assert.ok(r[mode].classes.delta.lo<0&&r[mode].classes.delta.hi>0)
    assert.equal(r[mode].classes.candidate.w,1123)
    assert.equal(r[mode].classes.reference.w,1119)
  }
})
