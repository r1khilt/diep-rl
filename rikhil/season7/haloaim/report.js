import {read} from '../../season6/common.js'
import {dir,report} from './evaluate.js'

export function totals(){
 const rows={screen:read(dir+'screen.json').usage}
 for(const [i,r] of read(dir+'search.json').entries())rows['search'+i]=r.data.usage
 for(const k of ['selection','fit','confirm','variation','off','cadence'])rows[k]=read(dir+k+'.json').data.usage
 return Object.fromEntries(Object.entries(rows).map(([key,{jobs,ticks,ms}])=>[key,{jobs,ticks,ms}]))
}
if(import.meta.main){
 const usage=totals()
 console.table(usage)
 for(const k of ['jobs','ticks','ms'])console.log(k,Object.values(usage).reduce((s,r)=>s+r[k],0))
 for(const stage of ['confirm','variation','off','cadence']){
   const record=read(dir+stage+'.json')
   const groups=report(record)
   console.log(stage,record.data.activity.Halo)
   for(const [name,s] of Object.entries(groups)){
     if(stage==='off'&&name!=='all'&&s.Halo.score===s.Facets.score)continue
     const pct=x=>(100*x).toFixed(2)
     const delta=v=>v?[v.mean,v.lo,v.hi].map(pct).join('/'):''
     console.log(name,s.Halo.wdl.join('/'),pct(s.Halo.score),pct(s.Facets.score),delta(s.Facets.delta))
     if(name==='all')for(const [k,v] of Object.entries(s))console.log(k,v.wdl.join('/'),pct(v.score),delta(v.delta))
   }
 }
}
