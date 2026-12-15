import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {schedule,play,experts,train} from './game.js'
export function race(seed,n,roster,conditions,arms){
 const records={}
 for(const fixed of arms){
   const rows=[]
   for(const q of schedule(seed,n,roster,conditions))rows.push(play(q,roster[q.enemy],{fixed,experts}))
   records[fixed]=rows
   const {w,l,d,points}=summarize(rows)
   console.log(seed,fixed,w,l,d,points,rows.filter(g=>g.id).length)
   save('runs/s7/prismarc-'+seed+'.json',records)
 }
 return records
}
if(import.meta.main){
 race(1630100000,2,train,['center','open'],['Keep',...Object.keys(experts)])
}
