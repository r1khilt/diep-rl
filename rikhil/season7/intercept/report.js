import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {analyze,packet,schedule} from './evaluate.js'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const summarize=g=>({w:g.w,l:g.l,d:g.d,points:g.points,delta:g.delta})
const split=x=>Object.fromEntries(Object.entries(x).map(([k,g])=>[k,summarize(g)]))
export function compact(c,fit,evaluation,cost){
  assert.ok(evaluation.done)
  const {seed,n,limit,records,usage}=evaluation
  const spec=packet(c,fit,seed,n,limit)
  const analysis=analyze(spec,records)
  assert.deepEqual(analysis,evaluation.stats)
  assert.equal(usage.jobs,schedule(spec).length*6)
  assert.equal(usage.ticks,Object.values(records).flat().reduce((s,g)=>s+g.ticks,0))
  const scores={}
  for(const [k,q] of Object.entries(analysis)){
    const returns=records[k].map(g=>g.result)
    scores[k]={...summarize(q),returns,matrix:q.matrix,totals:q.totals,vsCoast:q.vsCoast,
      byMode:split(q.byMode),group:split(q.group),opponents:split(q.opponents)}
  }
  const {model,...training}=fit
  return {training,modelHash:hash(model),confirmation:{seed,n,limit,usage,scores},cost}
}
if(import.meta.main){
  const [name,config,weights,results,timing]=process.argv.slice(2)
  const c=read(config),fit=read(weights)
  const q=compact(c,fit,read(results),timing?read(timing):undefined)
  if(name==='local'){
    assert.equal(c.size,'pilot')
    save('season7/intercept/local.json',fit.model)
    save('season7/intercept/pilot.json',q)
  }else{
    assert.match(name,/^intercept-[a-z0-9-]+$/)
    save('runs/s7/'+name+'.json',q)
  }
}
