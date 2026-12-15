import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {compact,expand} from '../ripple/report.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'

export function collect(){
 const run=id=>read('runs/s7/undertow-'+id+'.json')
 const merge=(a,b)=>{
   assert.deepEqual(a.tasks,b.tasks)
   assert.equal(a.n,b.n)
   assert.equal(a.usage.workers,b.usage.workers)
   const usage={workers:a.usage.workers}
   for(const k of ['jobs','ticks','ms'])usage[k]=a.usage[k]+b.usage[k]
   return {...a,usage,records:{...a.records,...b.records}}
 }
 const result={replication:compact(run('replicate')),transfer:compact(merge(run('transfer'),run('transfer-flow'))),fresh:compact(run('fresh'))}
 return result
}
export function report(result){
 const score=rows=>[1,-1,0].map(k=>rows.filter(g=>g.result===k).length)
 const summary={}
 for(const [key,data] of Object.entries(result)){
   const seed=data.tasks[0].seed
   const flow=expand(data,'Flow')
   summary[key]=Object.fromEntries(Object.keys(data.games).map(id=>{
     const rows=expand(data,id)
     return [id,{score:score(rows),points:interval(rows,null,4000,seed),
       ...(id==='Flow'?{}:{delta:transitions(flow,rows,seed)})}]
   }))
 }
 const all=[...expand(result.replication,'Flow'),...expand(result.fresh,'Flow')]
 summary.standard={score:score(all),points:interval(all,null,4000,result.replication.tasks[0].seed)}
 return summary
}
if(import.meta.main){
 const data=collect()
 save('runs/s7/undertow-outcomes.json',data)
 console.log(JSON.stringify(report(data),null,2))
}
