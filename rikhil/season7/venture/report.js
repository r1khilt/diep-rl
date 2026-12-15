import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from './config.js'
import {packet,analyze,schedule,actors} from './evaluate.js'

export function compact(c,fit,results,cost){
  const {seed,n,limit,usage,records}=results
  assert.equal(results.done,true)
  const spec=packet(c,fit,seed,n,limit)
  assert.equal(results.hash,digest(spec))
  assert.equal(usage.jobs,schedule(spec).length*2*actors.length)
  assert.equal(usage.ticks,Object.values(records).flat().reduce((s,g)=>s+g.ticks,0))
  const stats=analyze(spec,records)
  assert.deepEqual(results.stats,stats)
  const returns=Object.fromEntries(actors.map(k=>[k,records[k].map(g=>g.result)]))
  const training={hash:fit.hash,usage:fit.usage,seed:c.seed,noise:c.noise,starts:c.starts,
    limit:c.limit,rounds:c.rounds,state:fit.state,history:fit.history.map(h=>({
      metrics:h.metrics,returns:h.records.map(g=>g.result)}))}
  const {modes,train,held}=spec
  const confirmation={hash:results.hash,seed,n,limit,modes,train,held,usage,stats,returns}
  const model={...c.pilot,venture:{w:fit.state.avg}}
  return {model,summary:{modelHash:digest(model),training,confirmation,cost}}
}
if(import.meta.main){
  const dir='season7/venture/work/'
  const [name='local',config=dir+'pilot-in.json',train=dir+'pilot.json',
    evalPath=dir+'confirm.json',timing=name==='local'?dir+'cost.json':undefined]=process.argv.slice(2)
  const input=read(config),c=input.config??input
  const {model,summary}=compact(c,read(train),read(evalPath),timing?read(timing):undefined)
  if(name==='local'){
    assert.equal(c.size,'pilot')
    save('season7/venture/local.json',model)
    save('season7/venture/pilot.json',summary)
  }else{
    assert.match(name,/^venture-[a-z0-9-]+$/)
    save('runs/s7/'+name+'.json',summary)
    save('runs/s7/'+name+'-model.json',model)
  }
  for(const [k,s] of Object.entries(summary.confirmation.stats)){
    console.log(k,s.all,s.family,s.held)
  }
}
