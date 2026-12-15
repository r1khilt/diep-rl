import {read} from '../../season6/common.js'
import {expand} from '../ripple/report.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'

export function compare(data,actor){
 const ids=Object.keys(data.games)
 if(!ids.includes(actor))throw Error('Unknown candidate')
 const seed=data.tasks[0].seed
 const records=Object.fromEntries(ids.map(k=>[k,expand(data,k)]))
 const groups=['all',...new Set(data.tasks.flatMap(q=>[q.condition,q.enemy]))]
 return Object.fromEntries(groups.map(group=>{
   const sub=Object.fromEntries(ids.map(k=>[k,records[k].filter(q=>group==='all'||q.condition===group||q.enemy===group)
     .map(q=>({...q,condition:q.enemy+'/'+q.condition}))]))
   const scores={},deltas={}
   for(const k of ids){
     scores[k]=[1,-1,0].map(v=>sub[k].filter(g=>g.result===v).length)
     if(k!==actor)deltas[k]=transitions(sub[actor],sub[k],seed)
   }
   return [group,{scores,points:interval(sub[actor],null,4000,seed),deltas}]
 }))
}
if(import.meta.main){
 const [tag='drift-confirm',actor='Drift']=process.argv.slice(2)
 if(!/^drift-[\w-]+$/.test(tag))throw Error('Invalid report name')
 const raw=read('runs/s7/'+tag+'.json')
 for(const [key,q] of Object.entries(compare(raw.evaluation??raw,actor))){
   console.log(key,q.scores,q.points)
   for(const [k,v] of Object.entries(q.deltas))console.log('vs',k,v.points)
 }
}
