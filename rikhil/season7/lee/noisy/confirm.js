import {read} from '../../../season6/common.js'
import {pool,schedule,training,report} from '../panel.js'
const Lee=read('season7/lee/local.json'),Advance=read('season7/lee/noisy/candidate.json')
const roster={Maple:training.Maple,Snow:read('models/snow.json'),Atlas:read('models/atlas.json'),Talon:read('models/talon.json')}
const seed=981200000,n=6,limit=1500,layouts=['standard','danny'],modes=['combined']
const jobs=schedule(seed,n,roster,modes,layouts,limit)
const held=rows=>rows.filter(g=>g.enemy!=='Maple')
await pool(async(play,usage)=>{
  const rows=await play({Lee,Advance},jobs)
  const summary={Lee:report(rows.Lee),Advance:report(rows.Advance,rows.Lee)}
  summary.Lee.Held=report(held(rows.Lee)).All
  summary.Advance.Held=report(held(rows.Advance),held(rows.Lee)).All
  console.log(JSON.stringify({seed,n,limit,layouts,modes,field:Object.keys(roster),usage,summary,
    outcomes:{Lee:rows.Lee.map(g=>g.result),Advance:rows.Advance.map(g=>g.result)}}))
})
