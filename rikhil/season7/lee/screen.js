import {pool,schedule,Tidal,training,report} from './panel.js'
const candidates={
  Lee:{},Still:{self:0},Soon:{lead:.4,extra:-2,guard:245,curve:.45,wing:0},
  Track:{lead:.85,extra:1,guard:470,margin:7,velocity:1,curve:.9},
  Late:{shift:1,guard:405,velocity:.7,delay:6,margin:5},
  Ahead:{shift:2,guard:420,velocity:1,delay:6,margin:3}}
const modes=['fixed','combined'],n=2,seed=980020000,limit=780
await pool(async(play,usage)=>{
  const jobs=schedule(seed,n,training,modes,['standard','danny'],limit)
  const results={}
  let base
  for(const [id,p] of Object.entries({Tidal:null,...candidates})){
    const player=p?{...Tidal,lee:{swarm:p,heavy:p}}:Tidal
    const {rows}=await play({rows:player},jobs)
    const stats=report(rows,base)
    base??=rows
    results[id]={p,stats}
    console.error(id,stats.All.w,stats.All.l,stats.All.d,...modes.flatMap(m=>Object.keys(training).map(e=>stats[m+'/'+e].points)),usage.jobs)
  }
  console.log(JSON.stringify({seed,n,modes,limit,usage,results}))
})
