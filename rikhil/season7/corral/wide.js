import {pool,panel,compact,stats,log} from './pool.js'
import {player} from './roster.js'
export const fast=[7,5,7,7,7,0,0,0]
export const rush=[7,7,7,7,5,0,0,0]
export const wide={gap:940,arc:.6,depth:690,due:175}
export const options={
 Wide:{},Shadow:{route:1},High:{route:1,high:650,coast:70},Slide:{route:1,mix:1.9,weave:1.4,lift:2.1},
 Zig:{route:1,switch:15,mix:.4,weave:2.3,lift:3.5},
 Slow:{depth:660,count:8,pack:150,due:225,brake:3,commit:68},
 Edge:{route:1,coast:68,arc:.5,depth:770,mix:2,weave:1.9,lead:1,anticipate:.4},
 Six:{count:6,pack:210,depth:610,brake:5},All:{count:8,pack:235,depth:540,arc:.9},
 Guide:{drift:6,lead:4,anticipate:.45},Direct:{lead:1,anticipate:.1},
 Late:{lead:9,anticipate:1.05},Stall:{arc:.42,depth:750,pack:105,count:7,brake:5,due:165,orbit:2.4},
 Cluster:{depth:520,arc:1.12,brake:5,count:6,pack:135,due:150,route:1,mix:2},
 Scatter:{depth:685,twist:95,count:7,lead:3,anticipate:.2},Cover:{orbit:3,swap:23,margin:10,gap:1010,center:.15},
 Follow:{depth:495,arc:.4,due:116,drift:8,lead:6,anticipate:.4},
 SlowFast:{},Fast:{},Boost:{},Health:{},Brute:{}}
const builds={SlowFast:rush,Fast:[6,6,7,7,7,0,0,0],Boost:[7,7,7,5,7,0,0,0],
 Health:[3,6,7,7,7,0,3,0],Brute:[0,5,7,7,7,0,7,0]}
if(import.meta.main){
 const seed=1290030000,n=3,conditions=['slow','open'],limit=670
 const jobs=panel(seed,n,conditions,['Northstar'],limit)
 await pool(async(play,usage)=>{
   const results={}
   for(const [id,q] of Object.entries(options)){
     const model=player({...wide,...q},builds[id]??fast)
     const rows=await play(model,jobs),r=stats(rows)
     log(id,r)
     results[id]={model,...r,records:compact(rows)}
   }
   console.log(JSON.stringify({seed,n,limit,conditions,usage,results}))
 })
}
