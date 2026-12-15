import {read} from '../../season6/common.js'
import {pool,schedule,Tidal,training,report} from './panel.js'
const {Stone,Heavy,Falcon,Wing}=read('season7/recipes/elite.json').bench
const held={Stone,Snow:read('models/snow.json')}
const transfer={...held,Heavy,Falcon,Wing,Atlas:read('models/atlas.json')}
const panels={training,held,transfer,all:{...training,...transfer}}
const [file='season7/lee/local.json',s='980100000',k='4',list='fixed,combined,clean,short,view',opponents='training',maps='standard,danny']=process.argv.slice(2)
const seed=+s,n=+k,roster=panels[opponents],modes=list.split(','),layouts=maps.split(',')
const pilot=read(file)
if(!roster||!pilot.lee)throw Error('Expected Lee and a known panel')
const jobs=schedule(seed,n,roster,modes,layouts)
await pool(async(play,usage)=>{
  const base=[],candidate=[]
  for(const mode of modes){
    const rows=await play({Tidal,Lee:pilot},jobs.filter(g=>g.mode===mode))
    base.push(...rows.Tidal)
    candidate.push(...rows.Lee)
    const a=report(rows.Tidal),b=report(rows.Lee,rows.Tidal)
    console.error(mode,usage.jobs,usage.ticks,[a.All.w,a.All.l,a.All.d],[b.All.w,b.All.l,b.All.d],b.All.changed)
  }
  const summary={Tidal:report(base),Lee:report(candidate,base)}
  console.log(JSON.stringify({seed,n,modes,layouts,opponents,field:Object.keys(roster),lee:pilot.lee,usage,summary,
    outcomes:{Tidal:base.map(g=>g.result),Lee:candidate.map(g=>g.result)}}))
})
