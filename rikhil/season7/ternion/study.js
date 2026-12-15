import {game} from '../lagoon/game.js'
import {Lumen,primary,feeds,schedule,save} from './setup.js'
import {createTernion,tactics} from './index.js'
export function duel(task,rival,params,choose){
 let act
 const g=game(Lumen,rival,task,(base,side)=>act=createTernion(params,side,base,choose))
 return [...g,act.sample()]
}
export const jobs=schedule(1797901000,1,feeds,primary)
if(import.meta.main){
 const rows=[]
 for(const task of jobs){
   const results=tactics.map((_,fixed)=>duel(task,primary[task.enemy],{fixed}))
   rows.push([task,results])
   if(rows.length%8===0){
     save('screen',rows)
     console.log(rows.length,tactics.map((_,i)=>[1,0,-1].map(v=>rows.filter(r=>r[1][i][0]===v).length)))
   }
 }
}
