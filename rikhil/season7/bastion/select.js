import {pool,plan,stats,compact,log} from './pool.js'
import {base,changes,rate} from './range.js'
import {configs} from './probe.js'
export const settings={
 Aurora:null,Brake:base,Seek:{...base,...changes.Seek},Drift:{...base,...changes.Drift},
 Screen:{...configs.Screen,onlyHalf:true},Narrow:{...configs.Narrow,onlyHalf:true},
 Quick:{...base,seek:60,early:{...changes.Drift,until:88}},
 Spike:{...base,seek:60,early:{...configs.Soon,until:65}},
 Pierce:{...base,seek:60,early:{focus:.72,priority:.4,drive:2.3,lead:.84,extra:.3,until:85}}
}
export const selectors=[
  {seed:1300040000,n:6,conditions:['double','stride','close','far'],enemies:['Quay']},
  {seed:1300050000,n:4,conditions:['double','far'],enemies:['Scaled']}
]
export const jobs=(spec,limit)=>plan(spec.seed,spec.n,spec.conditions,spec.enemies,limit)
export const choose=results=>Object.keys(results).filter(k=>k!=='Aurora').sort((a,b)=>results[b].value-results[a].value)[0]
if(import.meta.main){
 const limit=1200,schedule=selectors.flatMap(s=>jobs(s,limit))
 await pool(async(play,usage)=>{
  const results={}
  for(const [id,p] of Object.entries(settings)){
    const rows=await play(p,schedule),q=stats(rows)
    log(id,q)
    const value=rate(q)
    results[id]={...q,params:p,value,records:compact(rows)}
  }
  const selected=choose(results)
  console.log(JSON.stringify({selectors,limit,usage,results,selected}))
 })
}
