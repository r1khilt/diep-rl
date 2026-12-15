import {Solstice} from '../solstice/recipe.js'
import {save} from '../../season6/common.js'
import {learn,modes,schedule} from '../helixmove/diagnose.js'
import {play} from './games.js'
export const screen={Baseline:null,Close:{},Press:{any:true,free:true},Chase:{free:true},
 Cover:{free:true,avoid:6,credit:.45},Late:{from:8,to:15,avoid:4,any:true},
 Early:{from:0,to:6,avoid:4,any:true},Drive:{hold:0,slide:0,any:true,free:true,avoid:.85}}
export async function run(name,variants,seed,n,limit,bench=learn,conditions=modes){
 const slots=schedule(seed,n,conditions,bench)
 const players=Object.fromEntries(Object.entries(variants).map(([k,p])=>[k,p?{...Solstice,closeout:p}:Solstice]))
 const jobs=Object.keys(players).flatMap(actor=>slots.map(q=>({...q,actor})))
 const rows=Object.fromEntries(Object.keys(players).map(k=>[k,[]]))
 const usage=await play(players,bench,limit,jobs,(r,i,u)=>{
   const actor=jobs[i].actor,{changes=0,windows=0,near=0,locked=0}=r.sample??{}
   rows[actor][i%slots.length]=[r.result,r.ticks,...r.hp,changes,windows,near,locked]
   if(u.jobs%slots.length===0){
     const g=rows[actor],tot=k=>Math.round(g.reduce((v,q)=>v+q[k],0))
     console.log(actor,u.jobs,u.ms,[1,0,-1].map(x=>g.filter(q=>q[0]===x).length),tot(2)-tot(3),tot(4),tot(5),tot(6),tot(7))
   }
 })
 save('runs/s7/closeout-'+name+'.json',{seed,n,limit,conditions,variants,enemies:Object.keys(bench),rows,usage})
}
if(import.meta.main)await run('screen',screen,1530000000,2,750)
