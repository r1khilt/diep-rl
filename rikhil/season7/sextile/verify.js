import {read,save} from '../../season6/common.js'
import {run,schedule,file,targets} from './games.js'
import {variant} from './search.js'
import {modes} from '../polar/bench.js'
import {interval} from '../stats.js'
import {others} from './negative.js'
import {opening} from '../wild/field.js'

export const disrupted=['jitter','burst','loss','uneven']
export const held={Rocketeer:targets.Rocketeer,NewA:variant(1777000010),NewB:variant(1777000011),
  NewC:variant(1777000012),NewD:variant(1777000013),Alternate:opening(55,1)}
export function summarize(data,filter=()=>true,id='Sextile'){
 const slots=schedule(data.config)
 const rows=k=>data.rows[k].map(([result,ticks,hp,opp,changed],i)=>{
  const q=slots[i]
  return {...q,condition:q.enemy+'/'+q.condition,mode:q.condition,result,ticks,hp,opp,changed}
 }).filter(filter)
 const a=rows(id),b=rows('Windrose')
 const count=x=>[1,0,-1].map(v=>x.filter(q=>q.result===v).length)
 return {score:interval(a,null,4000,1778500000),difference:interval(a,b,4000,1778500000),
  counts:count(a),control:count(b),changed:a.filter(q=>q.changed).length}
}
export function analyze(data){
 const report={all:summarize(data)}
 for(const condition of data.config.conditions)report[condition]=summarize(data,q=>q.mode===condition)
 if(data.config.enemies.length<10){
  for(const enemy of data.config.enemies)report[enemy]=summarize(data,q=>q.enemy===enemy)
  report.disrupted=summarize(data,q=>disrupted.includes(q.mode))
  if(data.config.enemies.length>1)report.fresh=summarize(data,q=>q.enemy!=='Rocketeer')
  if(data.config.enemies.length>1)report.freshDisrupted=summarize(data,q=>q.enemy!=='Rocketeer'&&disrupted.includes(q.mode))
 }
 return report
}
export function verify(){
 const p=read(file('local')),players={Windrose:null,Sextile:p}
 for(const [name,bench,seed,conditions,n] of [
   ['fixed',{Rocketeer:targets.Rocketeer},1778000000,Object.keys(modes),22],
   ['general',held,1778100000,Object.keys(modes),8],
   ['side',others,1778200000,['center','jitter','sampled','burst'],1]
 ]){
  const data=run(name,players,bench,seed,conditions,n,1500)
  const report=analyze(data)
  save(file(name),{...data,report})
  console.log(name,report.all,report.disrupted)
 }
}
if(import.meta.main)verify()
