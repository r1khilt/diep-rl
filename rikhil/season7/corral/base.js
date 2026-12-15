import {pool,panel,stats,compact,log} from './pool.js'
import {controls} from './roster.js'
const seed=1290010000,n=3,conditions=['open','slow','late'],limit=690
const jobs=panel(seed,n,conditions,['Northstar'],limit)
await pool(async(play,usage)=>{
  const results={}
  for(const [id,p] of Object.entries(controls)){
    const rows=await play(p,jobs),q=stats(rows)
    log(id,q)
    results[id]={...q,records:compact(rows)}
  }
  console.log(JSON.stringify({seed,n,conditions,limit,results,usage}))
})
