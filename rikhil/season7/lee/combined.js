import {pool,schedule,Tidal,training,report} from './panel.js'
const press={lead:.85,extra:1,guard:470,margin:7,velocity:1,curve:.9}
const early={shift:2,guard:420,velocity:1,delay:6,margin:3}
const players={
  Track:press,Ahead:early,
  Guard:{...press,self:0,shift:1,wing:0},
  Deep:{...press,shift:1,delay:7,margin:12,velocity:.6,curve:.6,lead:.4},
  Charge:{...early,drive:2,guard:180,margin:1,self:0},
  Lead:{...press,shift:1,drive:.67,margin:4},
  Loose:{...press,shift:1,orbit:1.2,self:0},
  Wide:{...early,guard:290,stack:.82,velocity:.74},
  Swarm:{...early,guard:535,curve:.55,velocity:.7,drive:.3},
  Core:{...early,guard:240,margin:5,drive:.45,orbit:.65,delay:5,lead:.75,extra:-1}}
const seed=980040000,n=3,limit=820
await pool(async(play,usage)=>{
  const jobs=schedule(seed,n,training,['combined'],['standard','danny'],limit)
  const results={}
  for(const [id,p] of Object.entries(players)){
    const {rows}=await play({rows:{...Tidal,lee:{swarm:p,heavy:p}}},jobs)
    const stats=report(rows)
    results[id]={p,stats}
    console.error(id,stats.All.w,stats.All.l,stats.All.d,stats.Maple.points,stats.Orbit.points,usage.jobs)
  }
  console.log(JSON.stringify({seed,n,limit,usage,results}))
})
