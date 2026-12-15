import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {packet,analyze,schedule} from './evaluate.js'

export function compact(c,fit,run){
  assert.equal(run.done,true)
  const {seed,n,limit,records,usage}=run
  const spec=packet(c,fit,seed,n,limit)
  const stats=analyze(spec,records)
  assert.deepEqual(stats,run.stats)
  assert.equal(usage.jobs,schedule(spec).length*8)
  assert.equal(usage.ticks,Object.values(records).flat().reduce((s,g)=>s+g.ticks,0))
  const {model,...training}=fit
  const hash=createHash('sha256').update(JSON.stringify(model)).digest('hex')
  const scores={}
  for(const [k,q] of Object.entries(stats)){
    const {w,l,d,points,delta,seen,held,vsFixed,matrix,counts,inactive,changed}=q
    const returns=records[k].map(r=>r.result)
    scores[k]={w,l,d,points,delta,seen,held,vsFixed,matrix,counts,inactive,changed,returns}
  }
  return {training,hash,confirmation:{seed,n,limit,usage,scores}}
}
if(import.meta.main){
  const [name,input,fit,confirmation]=process.argv.slice(2)
  const c=read(input),run=read(fit),result=compact(c,run,read(confirmation))
  if(name==='local'){
    assert.equal(c.size,'pilot')
    save('season7/contact/local.json',run.model)
    save('season7/contact/pilot.json',result)
    if(run.fixed===2)save('runs/s7/contact-shelter.json',{...c.pilot,contact:{start:c.start,code:2}})
  }else{
    assert.match(name,/^contact-[a-z0-9-]+$/)
    save('runs/s7/'+name+'.json',result)
  }
}
