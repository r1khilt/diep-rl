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
