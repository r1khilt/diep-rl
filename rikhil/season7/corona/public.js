import {load,file} from './games.js'
import {verify} from './audit.js'
import {save} from '../../season6/common.js'
import {school} from './index.js'
export function deployment(){
 return {build:school.build,corona:load('local')}
}
export function audit(){
 const {games,ticks,ms}=verify()
 return {jobs:games,games,ticks,ms}
}
export function comparison(){
 const panels={}
 for(const key of ['leaders','transfer']){
  const stats=load(key+'Stats'),contrasts=load(key+'Contrasts')
  const rows={}
  for(const id of ['School','Restored','Fixed','Corona']){
   const {counts,score,diff}=stats[id].all
   rows[id]={counts,score,vsSchool:diff}
  }
  const {counts,score}=contrasts.Estrel.School.all
  rows.Estrel={counts,score}
  const vs=Object.fromEntries(Object.entries(contrasts).map(([k,s])=>[k,s.Corona.all.diff]))
  const opponents={}
  for(const [name,s] of Object.entries(stats.Corona)){
   if(['all','seat0','seat1'].includes(name)||!name.match(/^[A-Z]/))continue
   opponents[name]={counts:s.counts,score:s.score,vsSchool:s.diff}
  }
  panels[key]={rows,vs,opponents}
 }
 const ablation=Object.fromEntries(Object.entries(load('ablateStats')).map(([k,v])=>[k,v.all.counts]))
 return {usage:audit(),panels,ablation,microseconds:load('cost').median}
}
if(import.meta.main){
 save(file('model'),deployment())
 const result=comparison()
 save(file('summary'),result)
 console.log(result.usage)
}
