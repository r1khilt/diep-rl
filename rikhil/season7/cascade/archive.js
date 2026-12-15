// Export deployments and per-start outcomes without duplicating raw trajectories.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {aggregate} from './aggregate.js'
import {compact} from './report.js'
import {scaled} from './scale.js'
import {actor,digest} from './config.js'
import {packet,actors,schedule} from './evaluate.js'

export function archive(){
  const rows=[1,2,3].map(i=>{
    const get=k=>read('runs/s7/cascade-r0'+i+'-'+k+'.json')
    const c=scaled(i,4096)
    assert.deepEqual(get('in'),c)
    const fit=get('fit'),{summary}=compact(c,fit,get('check'))
    assert.deepEqual(JSON.parse(JSON.stringify(summary)),get('summary'))
    return {summary,weights:{Cascade:fit.Cascade.model,Reward:fit.Reward.model}}
  })
  return {rows,pooled:aggregate(rows.map(r=>r.summary))}
}
export function audit({rows,pooled}){
  assert.equal(rows.length,3)
  const total={jobs:0,ticks:0}
  for(const [j,{summary,weights}] of rows.entries()){
    const c=scaled(j+1,4096),{training,confirmation}=summary
    const {seed,n,limit,usage,stats,returns}=confirmation
    assert.deepEqual([seed,n,limit],[1378700000,16,1500])
    const fit={usage:training.usage}
    for(const id of ['Cascade','Reward']){
      const model=weights[id]
      assert.equal(digest(model),training[id].modelHash)
      fit[id]={model,metrics:training[id].metrics}
    }
    assert.equal(digest(actor(c,{model:weights.Cascade})),summary.modelHash)
    const spec=packet(c,fit,seed,n,limit)
    assert.equal(digest(spec),confirmation.hash)
    assert.deepEqual(schedule(confirmation),schedule(spec))
    const tasks=schedule(spec)
    const checks={all:()=>true,core:q=>spec.train.includes(q.enemy),held:q=>spec.held.includes(q.enemy)}
    for(const id of actors)for(const [group,match] of Object.entries(checks)){
      const result=returns[id].filter((r,i)=>match(tasks[i>>1]))
      const {games,w,l,d,points}=stats[id][group]
      assert.deepEqual([games,w,l,d],[result.length,...[1,-1,0].map(k=>result.filter(v=>v===k).length)])
      assert.equal(points,(w+d/2)/games)
    }
    assert.equal(usage.ticks,actors.reduce((s,id)=>s+stats[id].all.ticks,0))
    for(const k of ['jobs','ticks'])total[k]+=usage[k]+training.usage[k]
  }
  assert.deepEqual(pooled,aggregate(rows.map(r=>r.summary)))
  return total
}
if(import.meta.main){
  const path='season7/cascade/replicas.json'
  const q=process.argv[2]==='export'?archive():read(path)
  console.log(audit(q),q.pooled.points)
  if(process.argv[2]==='export')save(path,q)
}
