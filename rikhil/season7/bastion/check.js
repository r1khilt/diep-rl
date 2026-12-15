import {pool,plan,stats,compact,log} from './pool.js'
import {configs} from './probe.js'
const seed=1300020000,n=9,conditions=['double','far','stride','standard'],enemies=['Quay'],limit=1100
const jobs=plan(seed,n,conditions,enemies,limit)
await pool(async(play,usage)=>{
 const results={}
 for(const id of ['Aurora','Brake','Narrow','Screen','Soon']){
  const rows=await play(configs[id],jobs),q=stats(rows)
  log(id,q)
  results[id]={...q,records:compact(rows)}
  console.error(conditions.map(c=>stats(rows.filter(g=>g.condition===c)).w))
 }
 console.log(JSON.stringify({seed,n,conditions,enemies,limit,usage,results}))
})
