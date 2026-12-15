import {read} from '../../season6/common.js'
import {path} from './game.js'
import {check,report} from './run.js'
if(import.meta.main){
 for(const id of ['screen','confirm','unseen']){
   const data=read(path(id))
   const table=check(id,data)
   for(const [name,arm] of Object.entries(table)){
     const {w,l,d,score,delta}=arm
     console.log(id,name,w,l,d,...[score,delta.mean,delta.lo,delta.hi].map(x=>(100*x).toFixed(2)))
   }
   for(const condition of new Set(data.rows.map(q=>q.job.condition))){
     const group=data.rows.filter(q=>q.job.condition===condition)
     console.log(condition,group.length,Object.keys(table).map(k=>[k,report(group,k).score]))
   }
 }
}

export function contrast(rows,arm,control){
 const games=key=>rows.map(({job,out})=>({...job,result:out[key][0]}))
 return interval(games(arm),games(control),4000,1795590200)
}
import {interval} from '../stats.js'
if(import.meta.main){
 const all=['confirm','unseen'].flatMap(id=>read(path(id)).rows)
 for(const control of ['Vortex','Linear','Joint'])console.log('Combined Echo vs',control,contrast(all,'Echo',control))
}
