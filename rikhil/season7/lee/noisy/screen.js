import {Lee} from '../lock.js'
import {pool,schedule,training,report} from '../panel.js'
const candidates={Lee:{},Still:{self:0},Blur:{stack:.74},Wide:{guard:600,margin:8,velocity:.82},
  Reach:{guard:490,margin:6,velocity:.8,curve:.38,self:.28,shift:0},
  Press:{guard:290,margin:8,curve:.52,self:0,drive:.5},Follow:{guard:340,margin:5,velocity:.8,curve:.72,self:.3},
  Clear:{guard:340,margin:12,velocity:.78,curve:.64,drive:-.6},
  Square:{guard:480,velocity:.65,margin:6,delay:6,shift:1,wing:1,stack:.87},
  Nearest:{guard:500,velocity:.85,margin:0,curve:.5,delay:6,shift:1,wing:1},
  Tight:{guard:370,margin:2,curve:1.1,velocity:.65,wing:1,orbit:.5},
  Cut:{guard:410,margin:5,curve:.75,velocity:.8,wing:1,drive:.4,delay:6,shift:1}}
const seed=981000000,n=4,limit=740
await pool(async(play,usage)=>{
  const jobs=schedule(seed,n,{Maple:training.Maple},['combined'],['standard','danny'],limit)
  const results={}
  for(const [id,params] of Object.entries(candidates)){
    const player=structuredClone(Lee)
    player.lee.swarm.variable={...player.lee.swarm.variable,...params}
    const {rows}=await play({rows:player},jobs)
    const stats=report(rows).All
    results[id]={params,stats}
    console.error(id,stats.w,stats.l,stats.d,stats.points)
  }
  console.log(JSON.stringify({seed,n,limit,usage,results}))
})
