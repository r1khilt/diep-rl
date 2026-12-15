import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {profiles,target,pilots,expectation} from './target.js'

export const panel=(seed,n,players,bench=target,conditions=profiles,limit=1500)=>({seed,n,bench,conditions,players,limit})
export const panels={
  screen:panel(2029700000,4,pilots),
  build:panel(2029700100,18,pilots),
  longer:panel(2029700300,12,pilots,target,profiles,3000)
}
export function report(id){
  const spec=panels[id],g=check(spec,read('season7/mosaic/'+id+'.json'))
  for(const [k,v] of Object.entries(g)){
    const score=r=>(r.result+1)*.5
    const s=Object.keys(spec.bench).map(enemy=>{
      const rows=v.filter(r=>r.enemy===enemy)
      return rows.reduce((a,r)=>a+score(r),0)/rows.length
    })
    const pct=x=>(100*x).toFixed(2)
    console.log(id,k,'mixture',pct(expectation(v,score)),...s.map(pct))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else await experiment('mosaic',panels)
}
