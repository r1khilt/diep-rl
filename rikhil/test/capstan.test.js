import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {trials,withScale,Orrery} from '../season7/capstan/recipe.js'
import {questions,result,analyze} from '../season7/capstan/report.js'
import {plan,match} from '../season7/polar/bench.js'
const load=id=>read('season7/capstan/'+id+'.json')
test('Capstan compares the single, combined and scaled interventions on matched starts',()=>{
  const counts=result(Object.keys(questions))
  const total=Object.values(counts).reduce((m,c)=>m+c.usage.jobs,0)
  assert.equal(total,92928)
  const view=name=>counts[name].reports.map(r=>r.whole)
  const [timing,pursuit,both]=view('isolate')
  assert.equal(timing.after.w,862)
  assert.equal(pursuit.after.w,929)
  assert.equal(both.after.w,1016)
  assert.ok(Math.abs(both.delta.mean-timing.delta.mean-pursuit.delta.mean)<1e-12)
  assert.deepEqual(trials.cross.players.Fresh,withScale(Orrery))
  const [a,b,c,d]=view('cross')
  assert.ok(a.delta.lo>0&&b.delta.lo<0&&c.delta.lo>0&&d.delta.lo<0)
  assert.ok(view('scale')[2].delta.lo<0&&view('scale')[2].delta.hi>0)
  assert.equal(view('field')[0].after.w,14681)
  for(const [id,v] of Object.entries(counts)){
    const c=trials[id],data=load(id),schedule=plan(c)
    assert.equal(v.usage.jobs,schedule.length*Object.keys(c.players).length)
    for(const {whole,classes,conditions} of v.reports){
      for(const groups of [conditions,classes]){
        assert.equal(Object.values(groups).reduce((s,a)=>s+a.changed,0),whole.changed)
        assert.equal(Object.values(groups).reduce((s,a)=>s+a.starts,0),whole.starts)
      }
    }
    data.hash='bad'
    assert.throws(()=>analyze(id,data))
  }
})
test('A held-out Capstan field change reproduces under the deployed dispatcher',()=>{
  const raw=load('field'),c=trials.field,list=plan(c)
  const j=raw.records.Scaled.findIndex((row,i)=>row[0]!==raw.records.Orrery[i][0])
  assert.ok(j>=0)
  for(const k of Object.keys(c.players))for(const i of [j,j^1])
    assert.deepEqual(match(c,list[i],k),raw.records[k][i])
})
