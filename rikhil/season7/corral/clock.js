import {pool,panel,compact,stats,log} from './pool.js'
import {player,controls} from './roster.js'
import {wide,fast} from './wide.js'
const seed=1290040000,n=4,conditions=['open','queued','slow','third','fourth','late','lag'],limit=780
const models={Maple:controls.Maple,Direct:player({...wide,count:0},fast),Wide:player(wide,fast),Six:player({...wide,count:6,pack:210,depth:610,brake:5},fast)}
const jobs=panel(seed,n,conditions,['Northstar'],limit)
await pool(async(play,usage)=>{
  const results={}
  for(const [id,p] of Object.entries(models)){
    const groups={}
    for(const mode of conditions){
      const rows=await play(p,jobs.filter(r=>r.condition===mode).map(r=>({...r,seed:seed+(r.seed-seed)%n})))
      const q=stats(rows)
      log(id+' '+mode,q)
      groups[mode]={...q,records:compact(rows)}
    }
    results[id]=groups
  }
  console.log(JSON.stringify({seed,n,conditions,limit,usage,results}))
})
