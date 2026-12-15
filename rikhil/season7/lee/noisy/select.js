import {Lee} from '../lock.js'
import {pool,schedule,training,report} from '../panel.js'
import {read} from '../../../season6/common.js'
const {results:r}=read('season7/lee/noisy/screen.json')
const candidates={Lee:{},Square:r.Square.params,Wide:r.Wide.params,Clear:r.Clear.params,
  Advance:{...r.Square.params,commit:1.5},Blend:{...r.Square.params,velocity:.82,guard:540,commit:1.2,self:0}}
const seed=981100000,n=5,limit=1500
await pool(async(play,usage)=>{
  const jobs=schedule(seed,n,{Maple:training.Maple},['combined'],['standard','danny'],limit)
  const results=[]
  for(const [id,params] of Object.entries(candidates)){
    const player=structuredClone(Lee)
    player.lee.swarm.variable={...player.lee.swarm.variable,...params}
    const {rows}=await play({rows:player},jobs)
    const stats=report(rows).All
    results.push({id,params,stats})
    console.error(id,stats.w,stats.l,stats.d,stats.points)
  }
  results.sort((a,b)=>b.stats.points-a.stats.points||b.stats.w-a.stats.w)
  console.log(JSON.stringify({seed,n,limit,usage,results}))
})
