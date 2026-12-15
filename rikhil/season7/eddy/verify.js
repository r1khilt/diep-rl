import {read,save} from '../../season6/common.js'
import {game,baseline,run,schedule,file} from './games.js'
import {targets,dev,fresh} from './field.js'
import {modes} from '../polar/bench.js'
import {interval} from '../stats.js'
import {entireField} from '../sextant/panel.js'
import assert from 'node:assert/strict'
export const other=Object.fromEntries(Object.entries(entireField).filter(([,q])=>q.build.tank!==52))
export const all=Object.keys(modes),unseen=all.filter(q=>!dev.includes(q))
export function report(data){
 const slots=schedule(data.config)
 const panels={all:()=>true,first:q=>q.seat===0,second:q=>q.seat===1}
 if(data.config.enemies.length<=10)for(const key of data.config.enemies)panels[key]=q=>q.enemy===key
 if(data.config.conditions.length===all.length)panels.unseen=q=>unseen.includes(q.mode)
 const result={}
 for(const [label,filter] of Object.entries(panels)){
  const decode=k=>data.rows[k].map(([result,ticks,own,opp,changed],i)=>{
   const q=slots[i]
   return {...q,mode:q.condition,condition:q.enemy+'/'+q.condition,result,ticks,changed}
  }).filter(filter)
  const base=decode('Variable')
  const stats=result[label]={}
  for(const k of Object.keys(data.players)){
   const rows=decode(k)
   stats[k]={counts:[1,0,-1].map(v=>rows.filter(r=>r.result===v).length),
    changed:rows.filter(r=>r.changed).length,diff:interval(rows,base,4000,2030900000)}
  }
 }
 return result
}
export const panels={
 fixed:[targets,2030040000,all,6],
 transfer:[fresh,2030050000,unseen,3],
 other:[other,2030060000,['center','burst'],1]
}
if(import.meta.main){
 const Eddy=read(file('local'))
 for(const [key,args] of Object.entries(panels)){
  const packet=run(key,{Variable:null,Eddy},...args)
  const stats=report(packet)
  console.log(key,stats.all.Eddy)
 }
}
