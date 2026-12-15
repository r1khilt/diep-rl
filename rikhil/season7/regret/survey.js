// Fixed-control development screen. Larger comparisons use evaluate.js.
import {read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize,hp} from '../league.js'
const A=read('season7/vtrace/cross.json'),B=read('season7/recipes/elite.json').bench.Sparrow
const list=[0,1,2,3,4,5,6,7,8,10,11,14,15,17,18,21,22,24,28,35]
await withPool(async play=>{
 for(const code of list){
   const p={...A,vtrace:{...A.vtrace,constant:code,refine:true}}
   const jobs=Array.from({length:12},(_,j)=>job(p,j%4<2?A:B,860000000+(j>>1),j%2,['standard','open','arena'][Math.floor(j/4)],500))
   const rows=await play(jobs),q=summarize(rows)
   const h=rows.map((r,j)=>r.hp[0]/hp(A)-r.hp[1]/hp(jobs[j].policies[1]))
   console.log(code,q.w,q.l,q.d,(h.reduce((a,b)=>a+b)/h.length).toFixed(3))
 }
},Number(process.env.S4_MAX_WORKERS||2))
