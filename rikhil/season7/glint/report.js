import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {expand} from '../ripple/report.js'
import {interval} from '../stats.js'

const delayed=q=>!['standard','open','arena','physics'].includes(q.condition)
export function summary(data){
 const reference=data.games.Relay?'Relay':'Glint'
 const entries=Object.entries(data.games)
 assert.ok(data.games[reference])
 const records=Object.fromEntries(entries.map(([id])=>[id,expand(data,id)]))
 const subsets={all:()=>true,full:q=>!delayed(q),delayed}
 for(const {enemy,condition} of data.tasks){
   subsets[enemy]=q=>q.enemy===enemy
   subsets[condition]=q=>q.condition===condition
 }
 const results={}
 for(const [label,include] of Object.entries(subsets)){
   const rows=id=>records[id].filter(include).map(q=>({...q,condition:[q.enemy,q.condition].join('/')}))
   const glint=rows(reference)
   if(!glint.length)continue
   const record=results[label]={}
   for(const id of Object.keys(records)){
     const games=rows(id)
     const [w,l,d]=[1,-1,0].map(r=>games.filter(q=>q.result===r).length)
     const score=(w+.5*d)/games.length
     record[id]={w,l,d,score,
       paired:interval(glint,id===reference?null:games,4000,data.tasks[0].seed)}
   }
 }
 return results
}
if(import.meta.main){
 for(const path of process.argv.slice(2)){
   const data=read(path)
   const pct=x=>(100*x).toFixed(2)
   console.log(path,data.usage)
   for(const [label,group] of Object.entries(summary(data))){
     const compact=Object.entries(group).map(([k,{w,l,d,score,paired:q}])=>
       k+' '+[w,l,d].join('/')+' '+pct(score)+' '+pct(q.mean)+' ['+pct(q.lo)+', '+pct(q.hi)+']')
     console.log(label,compact.join('  '))
   }
 }
}
