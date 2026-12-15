import {pool,plan,compact,stats,log} from './pool.js'
const seed=1300000000,n=5,conditions=['standard','double','far','close','open','stride'],limit=900
const enemies=['Quay','Scaled','Shield','Citadel']
await pool(async(play,usage)=>{
  const results={}
  const jobs=plan(seed,n,conditions,enemies,limit)
  for(const enemy of enemies){
    const rows=await play(null,jobs.filter(q=>q.enemy===enemy))
    results[enemy]={}
    for(const mode of conditions){
      const games=rows.filter(q=>q.condition===mode)
      const q=stats(games)
      log(enemy+' '+mode,q)
      results[enemy][mode]={...q,records:compact(games)}
    }
  }
  console.log(JSON.stringify({seed,n,conditions,limit,enemies,usage,results}))
})
