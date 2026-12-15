import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {duel,options} from '../../season6/duel.js'
import {recipe} from './config.js'
import {packet,schedule} from './evaluate.js'
import {compact} from './report.js'
import {interval} from '../stats.js'

const c=recipe('pilot'),model=read('season7/intercept/local.json')
const original=read('season7/intercept/pilot.json')
export const seed=1188200000,n=32
export const spec=packet(c,{...original.training,model},seed,n)
export const ids=['SafeStill','Coast','Intercept']
export const plan=schedule(spec).flatMap(g=>[0,1].map(seat=>({...g,seat})))
export const examples=[['Current',-1,1],['Flow',0,1],['Current',1,-1]]
export const layout=['overall','held','seen',...spec.held,...spec.train]
const totals=rows=>{
  const [w,l,d]=[1,-1,0].map(x=>rows.filter(g=>g.result===x).length)
  return {w,l,d,points:(w+d/2)/rows.length}
}
export function select(group,mode){
  const valid=r=>group==='overall'||(group==='held'?spec.held.includes(r.enemy):
    group==='seen'?spec.train.includes(r.enemy):group===r.enemy)
  return plan.flatMap((r,i)=>valid(r)&&(mode==='all'||r.condition===mode)?[i]:[])
}
export function panel(scores,indices){
  assert.ok(indices.length)
  const records=Object.fromEntries(ids.map(id=>[id,indices.map(i=>({...plan[i],result:scores[id].returns[i]}))]))
  const matrix=Array.from({length:3},()=>[0,0,0])
  const {SafeStill,Coast,Intercept}=records
  for(const [i,g] of Intercept.entries())matrix[1-SafeStill[i].result][1-g.result]++
  const counts=Object.fromEntries(ids.map(id=>[id,totals(records[id])]))
  return {counts,matrix,gain:interval(Intercept,SafeStill,4000,seed),vsCoast:interval(Intercept,Coast,4000,seed)}
}
export function examplesAt(scores){
  return examples.map(([enemy,before,after])=>{
    // Keep the middle example by combined duration in each displayed
    // transition. Include a regression, under identical selection rules.
    const choices=plan.flatMap((r,i)=>r.enemy===enemy&&scores.SafeStill.returns[i]===before&&
      scores.Intercept.returns[i]===after?[i]:[])
    const time=i=>scores.SafeStill.lengths[i]+scores.Intercept.lengths[i]
    choices.sort((a,b)=>time(a)-time(b)||a-b)
    assert.ok(choices.length)
    return choices[choices.length>>1]
  })
}
export function verify(q,deep=true){
  assert.deepEqual([q.seed,q.n,q.limit,q.modelHash,q.specHash],[seed,n,1500,digest(model),digest(spec)])
  assert.deepEqual([q.train,q.held,q.modes],[spec.train,spec.held,spec.modes])
  assert.equal(q.usage.jobs,3*plan.length)
  const {scores,groups}=q
  let ticks=0
  for(const id of ids){
    const entry=scores[id]
    assert.equal(entry.returns.length,plan.length)
    assert.equal(entry.lengths.length,plan.length)
    assert.ok(entry.returns.every(x=>[-1,0,1].includes(x)))
    assert.ok(entry.lengths.every(t=>Number.isInteger(t)&&t>0&&t<=q.limit))
    ticks+=entry.lengths.reduce((s,t)=>s+t,0)
    const {w,l,d,points}=entry
    assert.deepEqual({w,l,d,points},groups.overall.all.counts[id])
  }
  assert.equal(q.usage.ticks,ticks)
  assert.deepEqual(groups.overall.all.gain,scores.Intercept.delta)
  assert.deepEqual(groups.overall.all.vsCoast,scores.Intercept.vsCoast)
  assert.deepEqual(groups.overall.all.matrix,scores.Intercept.matrix)
  for(const k of ['held','seen'])assert.deepEqual(groups[k].all.gain,scores.Intercept.group[k].delta)
  for(const k of spec.modes)assert.deepEqual(groups.overall[k].gain,scores.Intercept.byMode[k].delta)
  if(deep)for(const group of layout)for(const mode of ['all',...spec.modes])
    assert.deepEqual(groups[group][mode],panel(scores,select(group,mode)))
  assert.deepEqual(q.examples,examplesAt(scores))
  return true
}

export function capture(input,records,i){
  const start=plan[i],{condition,seed,seat,enemy}=start
  const runs={}
  for(const id of ['SafeStill','Intercept']){
    const original=records[id][i],policies=[spec.models[id],spec.rivals[enemy]]
    const run=duel({condition,seed,seat,policies,limit:spec.limit,stride:4})
    for(const key of ['seed','condition','seat','result','hp','ticks','first','hurt','timeout'])
      assert.deepEqual(run[key],original[key])
    const {ticks,trace,result}=run
    assert.equal(result,input.scores[id].returns[i])
    assert.equal(ticks,input.scores[id].lengths[i])
    runs[id]={ticks,result,trace}
  }
  assert.deepEqual(runs.SafeStill.trace[0],runs.Intercept.trace[0])
  return {...start,side:options(seed,condition).side,index:i,runs}
}

if(import.meta.main){
  const get=id=>read('runs/s7/intercept-'+id+'.json')
  const raw=get('replica')
  assert.deepEqual(get('replica-in'),spec)
  const record=compact(c,get('fit'),raw,get('cost'))
  assert.deepEqual(record.training,original.training)
  assert.deepEqual(record.cost,original.cost)
  const {scores}=record.confirmation
  for(const key of ids)scores[key].lengths=raw.records[key].map(g=>g.ticks)
  const groups=Object.fromEntries(layout.map(k=>[k,Object.fromEntries(['all',...spec.modes]
    .map(mode=>[mode,panel(scores,select(k,mode))]))]))
  const q={...record.confirmation,modelHash:record.modelHash,specHash:digest(spec),cost:record.cost,
    train:spec.train,held:spec.held,modes:spec.modes,groups,examples:examplesAt(scores)}
  verify(q,false)
  const demos=q.examples.map(i=>capture(q,raw.records,i))
  save('dashboard/s7-intercept.json',q)
  save('dashboard/s7-paired.json',demos)
  console.log(q.usage,q.groups.overall.all)
  for(const {enemy,condition,index,seed} of demos)console.log(index,enemy,condition,seed)
}
