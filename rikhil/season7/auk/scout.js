import {detector} from '../haloaim/index.js'
import {modes} from '../polar/bench.js'
import {options} from '../../season6/duel.js'
import {save} from '../../season6/common.js'
import {tracking} from './track.js'
import {targets,run,file,schedule} from './games.js'
export const all=Object.keys(modes)
export function scout(){
 const signals=[]
 const data=run('scout',{Haven2:null},targets,1940000000,all,14,1500,q=>{
  const diag={frames:0,visible:0,prior:null,pair:null,big:null,first:null,hit:null,low:null}
  signals.push(diag)
  const previous=detector(),watch=tracking(options(q.seed,modes[q.condition].condition).side)
  return f=>{
   if(!f?.alive)return
   const s=watch(f)
   diag.frames++
   if(s.seen){diag.visible++;diag.first??=s.t}
   if(f.healthFraction<.99)diag.hit??=s.t
   if(f.healthFraction<.5)diag.low??=s.t
   if(previous(f))diag.prior??=s.t
   if(s.paired)diag.pair??=s.t
   if(s.big)diag.big??=s.t
  }
 })
 const slots=schedule(data.config)
 const summary={}
 for(const enemy of Object.keys(targets))for(const condition of all){
  const row=data.rows.Haven2.map(([result,ticks],i)=>({...slots[i],result,ticks,...signals[i]}))
     .filter(q=>q.enemy===enemy&&q.condition===condition)
  const lost=row.filter(q=>q.result<0)
  const stats=[1,0,-1].map(v=>row.filter(q=>q.result===v).length)
  const label=enemy+'/'+condition
  const coverage=['prior','pair','big'].map(k=>row.filter(q=>q[k]!==null).length)
  const early=lost.filter(q=>q.pair===null||q.pair>=(q.hit??q.ticks)).length
  const late=lost.filter(q=>q.ticks>=180).length
  summary[label]={stats,coverage,early,late}
  console.log(label,...stats,coverage,early,late)
 }
 save(file('scout'),{...data,signals,summary})
}
if(import.meta.main)scout()
