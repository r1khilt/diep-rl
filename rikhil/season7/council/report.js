import {interval} from '../stats.js'
import {read,save} from '../../season6/common.js'
import {file,schedule} from './run.js'
import {choose} from './index.js'
import {fit,tally} from './fit.js'
export function score(packet,rule){
 const slots=schedule(packet.config)
 const play=packet.rows.map(({x,g},i)=>{
  const q=slots[i],id=x?typeof rule==='number'?rule:choose(rule,x):0
  return {...q,condition:q.enemy+'/'+q.condition,result:g[id][0],prior:g[0][0]}
 })
 const part=filter=>{
  const a=play.filter(filter),b=a.map(q=>({...q,result:q.prior}))
  return interval(a,b,4000,2040910000)
 }
 return {...tally(packet.rows,rule),all:part(()=>true),first:part(q=>q.seat===0),second:part(q=>q.seat===1)}
}
export function report(packet,model,staticId){
 const conditional=fit(read(file('train')).rows,2040905000,128,true)
 const arms={Conditional:conditional,Relaxed:{...model,threshold:-.02},Haven2:0,Equinox:1,Kestrel:2,Council:model,Zero:{...model,threshold:0}}
 const out={staticId,oracle:packet.rows.filter(q=>q.g.some(g=>g[0]>q.g[0][0])).length}
 for(const [key,rule] of Object.entries(arms))out[key]=score(packet,rule)
 const slots=schedule(packet.config)
 out.enemies=Object.fromEntries(packet.config.enemies.map(key=>[key,tally(packet.rows.filter((_,i)=>slots[i].enemy===key),model)]))
 return out
}
if(import.meta.main){
 const model=read(file('local')),{staticId}=read(file('selection'))
 const result={}
 for(const name of ['train','valid','fixed','fresh','other']){
  const q=result[name]=report(read(file(name)),model,staticId)
  console.log(name,q.Council,'static',q[staticId===1?'Equinox':'Kestrel'].delta,'oracle',q.oracle)
 }
 save(file('report'),result)
}
