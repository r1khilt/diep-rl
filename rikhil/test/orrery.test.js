import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {plan,match} from '../season7/polar/bench.js'
import {pattern} from '../season7/orrery/pattern.js'
import {audit,fresh,report as auditResult} from '../season7/orrery/observe.js'
import {Reference,panels} from '../season7/orrery/recipe.js'
import {report} from '../season7/orrery/report.js'
import {analyze,baseline,studies,Orrery,Filtered,Narrow} from '../season7/orrery/repair.js'
import {reconstruct,pairedLeeward,cameras} from '../season7/orrery/evidence.js'
import {prepare} from '../season7/orrery/cloud.js'
const data=name=>read('season7/orrery/'+name+'.json')
const publicData=read('dashboard/s7-orrery.json')

test('A fan veto persists through later partial views, independent of ordering or camera translation',()=>{
  const body={color:15,radius:34,sides:1,x:413,y:-174}
  const q=(radius,x,y=0)=>({...body,radius,x:body.x+x,y:body.y+y})
  const view=(...list)=>({entities:[body,...list]})
  const fan=view(q(10,75,14),q(10,74,-12),q(14,62))
  const stream=view(q(10,75),q(14,64))
  const gated=pattern(true)
  assert.equal(gated(view(q(10,75))),false)
  assert.equal(gated({entities:[...stream.entities.slice(1)]}),false)
  assert.equal(gated(view(q(14,75),q(10,64))),false)
  assert.equal(gated(view(q(14,75),q(10,76))),false)
  assert.equal(gated(view(q(10,90),q(14,64))),false)
  assert.equal(gated(view({...q(10,75),self:true},q(14,64))),false)
  assert.equal(gated(view({...q(10,75),color:2},q(14,64))),false)
  assert.equal(gated(stream),true)
  assert.equal(gated(view()),true)
  assert.equal(gated(fan),false)
  assert.equal(gated(stream),false)
  for(const frame of [fan,{entities:fan.entities.toReversed().map(q=>({...q,x:q.x-300,y:q.y+90}))}]){
    const detect=pattern(true)
    assert.equal(detect(frame),false)
    assert.equal(detect(stream),false)
  }
  assert.equal(pattern(false)(view(q(14,75),q(10,64))),true)
})
test('The unmodified GRU, original ablation and two revisions retain separate identities',()=>{
  assert.equal(digest(Reference),'c0d61fd0d6e0cf1ce102f1f44e539fddec94c2c3658d907fc4912adb56846461')
  assert.equal(digest(Orrery),'f535dad678c82eed5b237f960998c829421e2b280096023f7342bc4a185d97bb')
  assert.deepEqual(read('models/orrery.json'),Orrery)
  assert.ok(!Reference.sextant.requireNarrow)
  assert.equal(Narrow.sextant.requireNarrow,true)
  assert.equal(Filtered.sextant.requireNarrow,'offset')
  assert.equal(Orrery.sextant.requireNarrow,'offset')
  assert.deepEqual(Orrery.leeward,read('season7/leeward/pilot.json').model)
  assert.ok(!Orrery.turnstile&&!Orrery.switchback)
  const sw=read('season7/switchback/local.json')
  assert.equal(typeof createAgent({...Orrery,switchback:sw},3000),'function')
  assert.throws(()=>createAgent({...Orrery,switchback:sw,turnstile:sw.tactics},3000))
  const q=report('ablation',data('ablation'))
  assert.equal(q.mismatches.length,0)
  assert.equal(q.traps.delta.mean,27/256)
  assert.equal(q.timing.delta.mean,-2.5/256)
  assert.equal(q.usage.jobs,2048)
})
test('Every new layout is independent of the repeated regression and the other primary panels',()=>{
  const starts=new Set()
  const specs=[panels.ablation,audit,fresh,...Object.values(studies)]
  for(const spec of specs){
    const jobs=plan(spec)
    for(let j=0;j<jobs.length;j+=2){
      const {seed}=jobs[j]
      assert.equal(starts.has(seed),false)
      assert.deepEqual(jobs[j+1],{...jobs[j],seat:1})
      if(spec!==studies.regression)assert.ok(seed>=1570000000&&seed<1580000000)
      starts.add(seed)
    }
  }
  assert.deepEqual(plan(studies.regression),plan(baseline))
  for(const [id,n] of Object.entries({field:18432,alternate:9216,changed:7680,mirror:5376})){
    const p=prepare(id,72)
    assert.equal(p.jobs,n)
    assert.equal(p.spec.jobs[0].name,'orrery-'+id)
    assert.equal(p.spec.jobs[0].entry,'polar/bench')
    assert.equal(p.spec.cpu,14)
  }
  assert.throws(()=>prepare('../xx',70))
})
test('Archived observations and score conversions rebuild the public study',()=>{
  const result=reconstruct()
  assert.deepEqual(result,publicData)
  const [old,offset]=result.detector
  assert.equal(old.SpreadShot.strict,12)
  assert.deepEqual([offset.SpreadShot.n,offset.SpreadShot.old,offset.SpreadShot.strict],[1680,1641,1])
  assert.equal(offset.Sprayer.strict,offset.Sprayer.old)
  assert.equal(offset.Sprayer.strict,1664)
  assert.equal(result.followup.repeat.delta.starts,2304)
  assert.equal(result.followup.harder.delta.starts,384)
  assert.equal(result.followup.field.delta.starts,2752)
  assert.equal(result.studies.field.whole.Reference.after.w,5420)
  assert.equal(result.studies.changed.whole.Reference.after.w,2411)
  assert.equal(result.studies.native.whole.Reference.after.w,1279)
  assert.equal(result.studies.settled.whole.Reference.after.w,1277)
  assert.equal(result.studies.native.whole.Reference.delta.starts,720)
  const broken=data('away')
  broken.records.Reference[1][3]='0123456789abcdef'
  assert.throws(()=>cameras(broken))
  assert.equal(result.studies.alternate.whole.Reference.after.w,4324)
  const cost=data('cost')
  assert.equal(cost.frames,cost.streams.reduce((n,r)=>n+r.n,0))
  assert.equal(cost.streams.length,48)
  for(const r of Object.values(cost.results)){
    assert.equal(r.cpu.length,cost.rounds)
    assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[4])
    assert.ok(r.p95>=r.medianWall&&r.p99>=r.p95)
  }
  const mirror=result.studies.regression.classes[42].Reference
  assert.equal(mirror.after.mean,.5)
  assert.deepEqual(mirror.grid,[[33,26,28],[0,0,0],[2,0,7]])
  assert.deepEqual(result.studies.stress.whole.Reference.grid,[[46,0,124],[3,12,5],[10,0,1240]])
  assert.equal(result.studies.leeward.whole.Reference.after.w,1419)
})
test('Observers and paired summaries reject incomplete, altered and misassigned archives',()=>{
  const probe=data('offset')
  assert.throws(()=>auditResult(probe,audit))
  probe.rows[0][0]=0
  assert.throws(()=>auditResult(probe,fresh))
  const q=data('stress')
  assert.throws(()=>analyze('field',q))
  q.records.Orrery[0][0]=8
  assert.throws(()=>analyze('stress',q))
  const l=read('season7/leeward/pilot.json')
  l.matched.pop()
  assert.throws(()=>pairedLeeward(l))
})
test('Dispatcher reproduces the archived repaired and original results on both seats',()=>{
  const spec=studies.stress,packet=data('stress'),tasks=plan(spec)
  const i=packet.records.Reference.findIndex((row,j)=>row[0]!==packet.records.Orrery[j][0])
  assert.ok(i>=0)
  for(const j of [i-i%2,i-i%2+1])for(const id of Object.keys(spec.players))
    assert.deepEqual(match(spec,tasks[j],id),packet.records[id][j])
})
