import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {describe} from './report.js'
import {evaluate} from './away.js'
import {Equinox,path,targets,roster} from './recipe.js'

// Keep these named panels unchanged if a new comparison is added.
export const first=['ablation','changes']
export function snapshot(primary,secondary,cost){
  assert.deepEqual(Object.keys(primary),first)
  const {model,base,reports}=describe(primary)
  const byClass=Object.fromEntries(targets.map(k=>[roster[k].build.tank,types[roster[k].build.tank].name]))
  const away=evaluate(secondary)
  for(const key of ['native','settled']){
    const result=away[key]
    const slim=q=>({candidate:q.candidate,control:q.reference,delta:q.delta})
    reports[key]={usage:{jobs:secondary.usage.jobs/2},all:slim(result.classes),
      byClass:Object.fromEntries(Object.entries(result.byClass).map(([k,v])=>[k,slim(v)]))}
  }
  const times=Object.fromEntries(Object.entries(cost.results).map(([k,v])=>[k,v.medianCPU]))
  const usage={jobs:0,ticks:0}
  for(const r of [...Object.values(primary),secondary])
    for(const k of ['jobs','ticks'])usage[k]+=r.usage[k]
  return {model,base,usage,byClass,reports,times,frames:cost.frames}
}
if(import.meta.main){
  const primary=Object.fromEntries(first.map(k=>[k,read(path(k)+'.json')]))
  const secondary=read('season7/equinox/away.json'),cost=read('season7/equinox/cost.json')
  const out=snapshot(primary,secondary,cost)
  save('season7/equinox/first.json',primary)
  save('models/equinox.json',Equinox)
  save('dashboard/s7-equinox.json',out)
  for(const [name,r] of Object.entries(out.reports)){
    console.log(name,r.all.candidate.mean,r.all.control.mean,r.all.delta)
    for(const [k,q] of Object.entries(r.byClass))console.log(out.byClass[k],q.delta.mean)
  }
}
