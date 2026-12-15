import {schedule} from './games.js'
import {interval} from '../stats.js'
export function score(data,base='Vortex'){
 const slots=schedule(data.spec)
 const decode=id=>data.rows[id].map(([result,ticks,own,other,at,changes],i)=>{
  const q=slots[i]
  return {...q,mode:q.condition,condition:q.enemy+'/'+q.condition,result,ticks,own,other,at,changes}
 })
 const part=(a,b)=>({counts:[1,0,-1].map(v=>a.filter(q=>q.result===v).length),
  score:interval(a,null,4000,2145480000),delta:interval(a,b,4000,2145480000),
  changed:a.filter(q=>q.changes).length})
 const result={}
 for(const id of Object.keys(data.rows)){
  const a=decode(id),b=decode(base)
  const out=result[id]={all:part(a,b)}
  for(const k of Object.keys(data.spec.bench))out[k]=part(a.filter(q=>q.enemy===k),b.filter(q=>q.enemy===k))
  for(const mode of data.spec.conditions)out[mode]=part(a.filter(q=>q.mode===mode),b.filter(q=>q.mode===mode))
  for(const seat of [0,1])out['seat'+seat]=part(a.filter(q=>q.seat===seat),b.filter(q=>q.seat===seat))
 }
 return result
}
export function ranked(packet){
 return Object.entries(packet.rows).map(([id,row])=>{
  const gain=row.reduce((s,[r])=>s+(1+r)/2,0)/row.length
  const pressure=row.reduce((s,[r,,a,b])=>s+(r===0?(a-b)/300:0),0)/row.length
  return {id,gain,pressure,objective:gain+.03*pressure}
 }).sort((a,b)=>b.objective-a.objective)
}
