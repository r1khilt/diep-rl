import {createTrim} from '../trim/index.js'
import {all,penta,play,schedule,trim,entireField,file} from './game.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
function probe(side,base){
 const frames=[]
 let plain,first=null,last=-1
 const rapid=createTrim(trim,side,f=>plain=base(f),5)
 function act(f){
   const a=rapid(f)
   if(!f?.alive||last===f.tick)return a
   last=f.tick
   if(plain!==a)first??=last
   const b=f.entities.find(o=>o.color===15&&!o.self&&o.sides===1&&o.radius===34)
   if(!b)return a
   const row=[]
   for(const o of f.entities)if(o.color===15&&!o.self&&o.sides===1&&o.radius===14){
     const x=o.x-b.x,y=o.y-b.y
     if(x*x+y*y<=100**2)row.push(x,y)
   }
   if(row.length&&frames.length<100)frames.push([f.tick,...row])
   return a
 }
 act.report=()=>({frames,first})
 return act
}
const enemies=penta(2110100000,2)
const records=[]
for(const q of schedule(2110200000,2,enemies)){
 const rapid=play(q,enemies[q.enemy],probe)
 const five=play(q,enemies[q.enemy],(_,b)=>b)
 records.push({rapid,five})
 if(records.length===12)console.log(records[0].rapid.frames.slice(0,20))
}
save(file('survey'),records)
console.log(...['rapid','five'].map(k=>summarize(records.map(r=>r[k]))))
const off=Object.fromEntries(['TripleShot','OctoTank','Fighter','Booster','TriAngle','Triplet','QuadTank','Twin','Sprayer','TripleTwin','Streamliner','SpreadShot'].map(k=>[k,entireField[k]]))
const negative=Array.from(schedule(2110300000,1,off,['center','half','burst','jitter']),q=>play(q,off[q.enemy],probe))
save(file('negatives'),negative)
console.log(summarize(negative))
