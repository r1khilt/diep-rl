// The no-lead centroid ablation holds firing cadence, angle conventions,
// visibility gate, steering and all 288 hidden starts fixed. Zero residual
// weights point at the current group. The reference controllers already
// ran on these layouts, so only the ablation needs new simulator calls.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {play,path,held} from './game.js'
import {createSounder} from './signal.js'
const zero=Array(20).fill(0)
export const centroid={aim:true,model:{x:zero,y:zero}}
export function compare(out,hidden){
 assert.equal(out.source,digest(hidden))
 assert.equal(out.results.length,hidden.rows.length)
 const games=arm=>hidden.rows.map(({job,results},i)=>({...job,result:(arm==='Centroid'?out.results[i]:results[arm])[0]}))
 const reference=games('Centroid')
 return Object.fromEntries(['Vortex','Escort','Centroid','Selected'].map(arm=>{
   const rows=games(arm)
   return [arm,{score:rows.reduce((n,r)=>n+(1+r.result)/2,0)/rows.length,delta:interval(rows,reference,4000,1795499001)}]
 }))
}
if(import.meta.main){
 const hidden=read(path('hidden'))
 if(process.argv[2]==='run'){
   const results=hidden.rows.map(({job})=>{
     const g=play(job,held,(side,base)=>createSounder(centroid,side,base))
     return [g.result,g.ticks,...g.hp,g.active,g.changes]
   })
   save(path('centroid'),{source:digest(hidden),results})
 }
 console.log(compare(read(path('centroid')),hidden))
}
