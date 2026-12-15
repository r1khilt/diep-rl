import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {model} from './roster.js'
import {stats,compact} from './pool.js'
import {settings,jobs,choose,selectors} from './select.js'
import {rate} from './range.js'
import {compare,panels,limit} from './confirm.js'
import {summary,spec,arms,limit as smallLimit} from './ablate.js'
import {schedule,summarize,settings as controls} from './negative.js'
export const get=id=>read('season7/bastion/'+id+'.json')
export function reconstruct(records,plan){
  assert.equal(records.length,plan.length)
  return records.map((entry,i)=>{
    assert.ok(entry.length===7&&entry.every(Number.isFinite))
    const [result,ticks,a,b,early,paid,visible]=entry
    assert.ok(Number.isInteger(ticks)&&ticks>0&&ticks<=plan[i].limit&&visible<=ticks&&visible>=0)
    assert.equal(result,Number(a>0)-Number(b>0))
    assert.ok(a<=0||b<=0||ticks===plan[i].limit)
    return {...plan[i],result,ticks,early,paid,visible,hp:[a,b],timeout:a>0&&b>0}
  })
}
function ledger(data){
  let n=0,ticks=0
  const collect=(records,plan)=>{
    const rows=reconstruct(records,plan)
    n+=rows.length;ticks+=stats(rows).ticks
    return rows
  }
  function check(){
    assert.equal(data.usage.jobs,n)
    assert.equal(data.usage.ticks,ticks)
  }
  return {collect,check}
}
export function selection(data){
  const {collect,check}=ledger(data)
  assert.deepEqual(data.selectors,selectors)
  const plan=selectors.flatMap(s=>jobs(s,data.limit))
  for(const [id,params] of Object.entries(settings)){
    const rows=collect(data.results[id].records,plan),q=stats(rows)
    assert.deepEqual(data.results[id],{...q,params,value:rate(q),records:compact(rows)})
  }
  assert.equal(data.selected,choose(data.results))
  assert.deepEqual(model(settings[data.selected]),get('local'))
  check()
}
export function confirmation(data){
  const {collect,check}=ledger(data)
  assert.deepEqual(data.panels,panels)
  assert.equal(data.limit,limit)
  assert.equal(data.selected,get('select').selected)
  for(const [id,s] of Object.entries(panels)){
    const plan=jobs(s,limit),entry=data.results[id]
    const a=collect(entry.records.base,plan),b=collect(entry.records.candidate,plan)
    assert.deepEqual(compare(s,a,b),entry)
  }
  check()
}
export function components(data){
  const {collect,check}=ledger(data)
  const plan=jobs(spec,smallLimit)
  assert.deepEqual(data.spec,spec)
  assert.equal(data.limit,smallLimit)
  let base
  for(const id of Object.keys(arms)){
    const r=data.results[id],rows=collect(r.records,plan)
    base??=rows
    assert.deepEqual(summary(rows,base),r)
  }
  check()
}
export function negatives(data){
  assert.deepEqual(data.settings,controls)
  assert.deepEqual(summarize(schedule(controls),data.records),data.summary)
  assert.equal(data.summary.Negative.changed,0)
  assert.equal(data.summary.FullFactory.changed,0)
  assert.ok(data.summary.ActiveFactory.changed>0)
}
if(import.meta.main){
  selection(get('select'))
  confirmation(get('confirm'))
  components(get('ablate'))
  negatives(get('negative'))
  console.log('Selection, frozen controller, intervals, components, command checks and workload totals verified.')
}
