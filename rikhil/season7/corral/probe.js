import {pool,panel,compact,stats,log} from './pool.js'
import {player,controls} from './roster.js'
const fast=[7,5,7,7,7,0,0,0]
const seed=1290020000,n=3,limit=575,conditions=['open','slow']
const models={Flock:controls.Flock,Maple:controls.Maple,Direct:player({count:0}),Main:player(),
  Stack:player({depth:540,arc:.86,pack:200,count:6,brake:4,due:90}),Wing:player({arc:1.54,depth:480,brake:3}),
  Rapid:player({count:6,depth:390,arc:.8,due:95},fast),Wide:player({gap:940,arc:.6,depth:690,due:175},fast),
  Repel:player({reel:185}),Weave:player({twist:138,count:6}),
  Rush:player({gap:90,orbit:.3,count:0,avoid:1,lead:4},fast),Close:player({gap:285,orbit:2,count:5,depth:442,arc:1.65,avoid:2}),
  Brake:player({count:8,brake:4,depth:635,arc:1.12,due:186,hold:70,commit:72},fast),
  Dense:player({count:8,brake:8,depth:510,arc:.91,pack:118,due:220,lead:4,anticipate:.4}),
  Ram:player({gap:0,orbit:0,count:0,avoid:0,center:0,lead:4},[7,0,0,7,5,7,7,0])}
const jobs=panel(seed,n,conditions,['Northstar'],limit)
await pool(async(play,usage)=>{
  const results={}
  for(const [id,p] of Object.entries(models)){
    const rows=await play(p,jobs),q=stats(rows)
    log(id,q)
    results[id]={...q,records:compact(rows)}
  }
  console.log(JSON.stringify({seed,n,limit,conditions,models,usage,results}))
})
