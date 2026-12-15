import {schedule} from './games.js'
import {interval} from '../stats.js'
export function rank(data){
 const keys=Object.keys(data.rows)
 return keys.map(k=>{
  const r=data.rows[k],w=r.filter(g=>g[0]>0).length,d=r.filter(g=>!g[0]).length
  const margin=r.reduce((a,[v,t,x,y])=>a+(x-y)/250-.25*v*t/1500,0)/r.length
  return {id:k,w,d,l:r.length-w-d,objective:(w+.25*d)/r.length+.06*margin}
 }).sort((a,b)=>b.objective-a.objective)
}
export function score(data){
 const slots=schedule(data.spec),result={}
 const decode=id=>data.rows[id].map(([result,ticks,own,rival,changes],i)=>{
  const q=slots[i]
  return {...q,mode:q.condition,condition:q.enemy+'/'+q.condition,result,ticks,own,rival,changes}
 })
 for(const id of Object.keys(data.rows)){
  const a=decode(id),b=decode('School')
  const inspect=filter=>{
   const x=a.filter(filter),y=b.filter(filter)
   return {counts:[1,0,-1].map(n=>x.filter(q=>q.result===n).length),
    score:interval(x,null,4000,1793991000),diff:interval(x,y,4000,1793991000),
    changed:x.filter(q=>q.changes).length}
  }
  const p=result[id]={all:inspect(()=>true)}
  for(const k of Object.keys(data.spec.bench))p[k]=inspect(q=>q.enemy===k)
  for(const k of data.spec.conditions)p[k]=inspect(q=>q.mode===k)
  for(const seat of [0,1])p['seat'+seat]=inspect(q=>q.seat===seat)
 }
 return result
}
