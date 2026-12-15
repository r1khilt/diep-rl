import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {actor,digest} from './config.js'
import {diagnostic} from './diagnostic.js'
import {packet,analyze,schedule,actors} from './evaluate.js'

export function compact(c,fit,evaluation,cost){
  const {seed,n,limit,records,usage}=evaluation
  assert.equal(evaluation.done,true)
  const spec=packet(c,fit,seed,n,limit)
  assert.equal(digest(spec),evaluation.hash)
  assert.equal(usage.jobs,schedule(spec).length*2*actors.length)
  assert.equal(usage.ticks,Object.values(records).flat().reduce((s,g)=>s+g.ticks,0))
  const stats=analyze(spec,records)
  assert.deepEqual(stats,evaluation.stats)
  const returns=Object.fromEntries(actors.map(k=>[k,records[k].map(g=>g.result)]))
  const {train,held,modes}=spec
  const confirmation={seed,n,limit,train,held,modes,usage,hash:evaluation.hash,stats,returns}
  const {Cascade,Reward,...training}=fit
  for(const [k,v] of Object.entries({Cascade,Reward}))training[k]={modelHash:digest(v.model),metrics:v.metrics}
  const model=actor(c,{model:Cascade.model})
  const summary={training,confirmation,modelHash:digest(model),cost}
  return {summary,model}
}
if(import.meta.main){
  const d='season7/cascade/work/'
  const [name='local',config=d+'pilot-in.json',fit=d+'fit.json',results=d+'confirm.json',
    timing=name==='local'?d+'cost.json':undefined]=process.argv.slice(2)
  const c=read(config)
  const {summary,model}=compact(c,read(fit),read(results),timing?read(timing):undefined)
  if(name==='local'){
    assert.equal(c.size,'pilot')
    summary.diagnostic=diagnostic(c,read(fit),read(d+'pilot.json'))
    save('season7/cascade/pilot.json',summary)
    save('season7/cascade/local.json',model)
  }else{
    assert.match(name,/^cascade-[a-z0-9-]+$/)
    save('runs/s7/'+name+'.json',summary)
    save('runs/s7/'+name+'-model.json',model)
  }
  for(const [k,v] of Object.entries(summary.confirmation.stats))console.log(k,v.all,v.core)
}
