import assert from 'node:assert/strict'
import {batch} from './index.js'
import {Haven2} from '../sirocco/recipe.js'
import {entireField as bench} from '../sextant/panel.js'
import {match,modes} from '../polar/bench.js'
const tune=gap=>({...Haven2,rudder:Object.fromEntries(['regular','sampled','irregular'].map(k=>
 [k,{...Haven2.rudder.regular,gap}]))})
export const players={Haven2,Close:tune(180),Far:tune(430),Off:{...Haven2,rudder:{keep:true}}}
export const spec={players,bench,limit:1500}
export function native(s,t){
 return Object.fromEntries(Object.keys(s.players).map(k=>[k,match(s,t,k)]))
}
export function check(a,b){
 assert.deepEqual(a,b)
 assert.equal(JSON.stringify(a),JSON.stringify(b))
}
if(import.meta.main){
 const tasks=[]
 let seed=2000010000
 for(const condition of Object.keys(modes)){
   for(const enemy of ['Triplet','SpreadShot','Twin']){
     for(const seat of [0,1])tasks.push({condition,enemy,seed,seat})
     seed++
   }
 }
 const rows=[]
 function time(fn){
   const c=process.cpuUsage(),t=performance.now(),out=fn(),wall=performance.now()-t
   const {user,system}=process.cpuUsage(c)
   return {wall,cpu:(user+system)/1000,out}
 }
 for(const [i,task] of [...tasks.slice(0,6),...tasks].entries()){
   let a,b,c
   const run=[()=>a=time(()=>native(spec,task)),()=>b=time(()=>batch(spec,task)),()=>c=time(()=>batch(spec,task,false))]
   for(let j=0;j<3;j++)run[(i+j)%3]()
   check(a.out,b.out.results);check(a.out,c.out.results)
   if(i<6)continue
   const {physical,shared,splits}=b.out
   rows.push({...task,physical,shared,splits,wall:[a.wall,b.wall,c.wall],cpu:[a.cpu,b.cpu,c.cpu],ticks:Object.values(a.out).map(g=>g[1])})
   if(rows.length%12===0)console.error(rows.length)
 }
 console.log(JSON.stringify(rows))
}
