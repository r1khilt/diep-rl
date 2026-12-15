import assert from 'node:assert/strict'
import {game,write} from './setup.js'
import {eddyline} from './index.js'
export function panel(id,seed,n,pilot,roster,modes,arms,choose=(p,x)=>p){
 const rows=[],start=performance.now()
 for(let i=0;i<n;i++)for(const mode of modes)for(const [enemy,rival] of Object.entries(roster)){
   for(const seat of [0,1]){
     const job={seed,mode,enemy,seat}
     let x
     const out=arms.map((p,j)=>game(pilot,rival,job,(base,side)=>eddyline(base,side,v=>{
       if(!j)x=v
       else assert.deepEqual(v,x)
       return choose(p,v)
     })))
     rows.push({job,x:x??null,out})
   }
   seed++
   if(rows.length%16===0){
     write(id,{arms,rows})
     console.log(rows.length,Math.round((performance.now()-start)/1000),arms.map((_,j)=>rows.reduce((s,r)=>s+r.out[j][0],0)))
   }
 }
 write(id,{arms,rows})
 return rows
}
