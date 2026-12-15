import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {recipe} from '../season7/polar/experiment.js'
import {panels,Windrose,Renewal} from '../season7/windrose/recipe.js'
import {costs,auditArc,auditStar} from '../season7/windrose/specialists.js'
import {trials,Orrery,Capstan} from '../season7/capstan/recipe.js'
import {proposal} from '../season7/capstan/run.js'
import {trellis} from '../season7/trellis/recipe.js'
const get=k=>read('season7/windrose/'+k+'.json')
test('The combined policies have separate, immutable controller identities',()=>{
  assert.deepEqual(Windrose,{...Capstan,trellis,starling:read('season7/starling/pilot.json').model,
    prismarc:read('season7/prismarc/local.json')})
  assert.equal(Renewal.sextant.requireNarrow,'offset')
  assert.equal(Windrose.sextant,Orrery.sextant)
  assert.notEqual(digest(Renewal.sextant),digest(Orrery.sextant))
  assert.deepEqual(Windrose.prismarc.experts.Orbit,read('season7/orbitals/local.json'))
  assert.deepEqual(Windrose.prismarc.experts.Orbit.build,Orrery.build)
  for(const w of [Windrose,Renewal]){
    const act=createAgent(w,3000)
    const f={alive:true,tick:0,entities:[],gridX:0,gridY:0}
    const out=act(f)
    assert.equal(act(f),out)
    assert.equal(act.sample().id,null)
  }
})
test('Archived candidate schedules are separate and cloud recipes are inert',()=>{
  const seen=new Set()
  for(const group of [panels,trials])for(const [key,c] of Object.entries(group)){
    const jobs=plan(c)
    for(const q of jobs)if(!q.seat){
      assert.ok(!seen.has(q.seed))
      seen.add(q.seed)
    }
    const spec=group===panels?recipe('windrose',panels,key,94):proposal(key,94)
    assert.equal(spec.total,jobs.length*Object.keys(c.players).length)
    assert.equal(spec.config.jobs[0].entry,'polar/bench')
    assert.equal(spec.config.jobs.length,1)
  }
  assert.throws(()=>recipe('windrose',panels,'../bad',90))
  assert.throws(()=>recipe('windrose',panels,'full',4))
  assert.throws(()=>proposal('unlisted',94))
})
test('The independently selected specialists retain matched outcomes without double-counting simulations',()=>{
  assert.deepEqual(costs(),get('work'))
  assert.equal(Object.values(costs()).reduce((a,b)=>a+b.jobs,0),15176)
  const packet=get('specialists')
  packet.paired[0][0]=5
  assert.throws(()=>auditArc(packet))
  assert.deepEqual(auditStar(packet).confirm,{jobs:3072,ticks:909382})
})
test('Windrose dispatch reproduces both seats of a changed and unchanged duel',()=>{
  const q=get('smoke'),c=panels.smoke,jobs=plan(c)
  check(c,q)
  const keys=Object.keys(c.players)
  assert.equal(q.usage.jobs,144)
  for(const condition of [true,false]){
    const i=q.records.Orrery.findIndex((row,i)=>row.some((x,j)=>x!==q.records.Windrose[i][j])===condition)
    assert.ok(i>=0)
    for(const id of keys)for(const j of [i,i^1])assert.deepEqual(match(c,jobs[j],id),q.records[id][j])
  }
})

import {matrix} from '../season7/windrose/report.js'
import {paired} from '../season7/polar/paired.js'
test('Windrose dashboard counts match each seat, class and delivery cell',()=>{
  assert.deepEqual(read('models/windrose.json'),Windrose)
  const plots=read('dashboard/s7-windrose.json')
  for(const [id,v] of Object.entries(plots)){
    const packet=get(id),spec=panels[id]
    const r=matrix(id,packet)
    assert.deepEqual(r,v)
    assert.equal(r.whole.starts*2,plan(spec).length)
    assert.equal(r.weights,digest(Windrose))
    assert.equal(r.prior,digest(Orrery))
    for(const seat of r.seats)for(const side of ['base','after']){
      const {w,l,d,games}=seat[side]
      assert.equal(w+l+d,games)
      assert.equal(games,r.whole.starts)
    }
    for(const [key,{values}] of Object.entries(r.rows)){
      const sum=q=>q.reduce((s,n)=>s+n,0)
      assert.equal(sum(Object.values(values).flat()),r.classes[key].starts*2)
      assert.equal(Object.keys(values).length,spec.conditions.length)
    }
  }
  const q=plots.short
  assert.equal(Object.keys(q.classes).length,48)
  assert.equal(q.whole.starts,1536)
  assert.deepEqual(q.whole.grid,[[175,2,53],[11,47,50],[10,3,2721]])
  assert.ok(q.whole.delta.lo>.015&&q.whole.delta.hi<.025)
  assert.equal(q.other.delta.mean,0)
  assert.equal(q.conditions.burst.after.l,79)
  assert.equal(q.classes[42].after.l,27)
})
test('Paired results reject stale hashes, invalid actors and incomplete records',()=>{
  const p=get('short')
  assert.throws(()=>paired(panels.short,p,'Renewal','Orrery'))
  assert.throws(()=>paired(panels.short,p,'Orrery','Orrery'))
  assert.throws(()=>matrix('short',{...p,hash:'wrong'}))
  assert.throws(()=>matrix('short',{...p,done:false}))
  const row=p.records.Windrose.pop()
  assert.throws(()=>matrix('short',p))
  p.records.Windrose.push(row)
  row[0]=9
  assert.throws(()=>matrix('short',p))
})
test('Timing uses identical streams, with one sample per model in each round',()=>{
  const {rounds,frames,streams,results}=get('cost')
  assert.equal(streams.length,64)
  assert.equal(frames,streams.reduce((s,r)=>s+r.n,0))
  assert.deepEqual(Object.keys(results),['Orrery','Windrose','Renewal'])
  for(const q of Object.values(results)){
    assert.equal(q.cpu.length,rounds)
    assert.equal(q.medianCPU,q.cpu.toSorted((a,b)=>a-b)[Math.floor(rounds/2)])
    assert.ok(q.medianWall>0&&q.p95>=q.medianWall&&q.p99>=q.p95)
  }
})

import {away,comparison} from '../season7/windrose/away.js'
test('Expanded and altered rosters have separate starts and independently checked totals',()=>{
  const p=read('dashboard/s7-windrose.json')
  assert.equal(p.full.whole.starts,8064)
  assert.equal(p.full.whole.after.w,14774)
  assert.equal(p.full.whole.after.l,1026)
  assert.equal(p.full.whole.after.d,328)
  assert.equal(p.full.whole.grid[0][2],282)
  assert.equal(p.full.whole.grid[2][0],47)
  assert.ok(p.full.whole.delta.lo>.021&&p.full.whole.delta.hi<.026)
  assert.equal(Object.keys(p.full.conditions).length,14)
  assert.equal(p.full.conditions.burst.after.l,225)
  assert.equal(p.variants.whole.starts,4536)
  assert.equal(Object.keys(p.variants.classes).length,12)
  assert.ok(p.variants.whole.delta.lo>.063)
  assert.equal(p.novel.whole.starts,6720)
  assert.equal(Object.keys(p.novel.classes).length,48)
  assert.ok(p.novel.whole.delta.hi<.003)
  for(const id of ['full','variants','novel']){
    const c=panels[id],rows=plan(c),archive=get(id)
    const i=archive.records.Windrose.findIndex(([r],i)=>archive.records.Orrery[i][0]!==r)
    assert.ok(i>=0)
    for(const key of Object.keys(c.players)){
      for(const j of [i,i^1])assert.deepEqual(match(c,rows[j],key),archive.records[key][j])
    }
  }
})
test('The second simulator preserves paired camera layouts and reports both weighting schemes',()=>{
  const archive=get('away'),q=comparison(archive)
  assert.deepEqual(q,read('dashboard/s7-windrose-away.json'))
  assert.equal(q.starts,1056)
  assert.equal(q.opponents,33)
  assert.equal(q.classes,13)
  assert.equal(q.usage.jobs,q.starts*8)
  assert.equal(q.usage.jobs,Object.keys(away.bench).length*away.n*8)
  assert.deepEqual(q.cameras.native,q.cameras.settled)
  assert.deepEqual(q.changes.Windrose,{terminal:126,outcome:0})
  assert.ok(q.cameras.native.classes.delta.lo>0)
  assert.ok(q.cameras.native.opponents.delta.mean<q.cameras.native.classes.delta.mean)
  archive.records.Windrose[2][3]='0'.repeat(16)
  assert.throws(()=>comparison(archive))
})
test('Windrose isolates the scaled selector and keeps the mirror panel separate',()=>{
  const {mirror,mixed}=read('dashboard/s7-windrose.json')
  assert.equal(mirror.whole.starts,1512)
  assert.equal(mirror.whole.after.w,1663)
  assert.equal(mirror.whole.after.l,899)
  assert.deepEqual(Object.keys(mirror.classes),['42'])
  assert.equal(mirror.other,null)
  assert.ok(mirror.whole.delta.lo>0)
  assert.equal(mixed.renewal.whole.starts,5376)
  assert.equal(mixed.renewal.weights,digest(Renewal))
  assert.deepEqual(mixed.renewal.whole.base,mixed.whole.after)
  assert.ok(mixed.renewal.whole.delta.lo<0&&mixed.renewal.whole.delta.hi>0)
})
