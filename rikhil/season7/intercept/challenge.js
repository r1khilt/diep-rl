// Prepare a direct paired upgrade check. Keep the pilot, rollout code and
// calibrated network unchanged. evaluate.js supports additional actor keys.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {packet,analyze,schedule} from './evaluate.js'

export function comparison(c,fit,robust,seed,n){
  const spec=packet(c,fit,seed,n)
  assert.equal(robust.variant,'robust')
  assert.deepEqual(robust.usage,fit.usage)
  spec.models.Robust=packet(c,robust,seed,n).models.Intercept
  return spec
}
export function report(spec,run){
  assert.equal(run.done,true)
  assert.deepEqual(analyze(spec,run.records),run.stats)
  const {Robust,Intercept}=run.records
  const subset=fn=>interval(Robust.filter(fn),Intercept.filter(fn),4000,spec.seed)
  return {usage:run.usage,seed:spec.seed,n:spec.n,vsPilot:subset(()=>true),
    open:subset(r=>r.condition==='open'),physics:subset(r=>r.condition==='physics'),
    held:subset(r=>spec.held.includes(r.enemy)),stats:run.stats}
}
if(import.meta.main){
  const [name,input,fit,variant,seed,n]=process.argv.slice(2)
  assert.match(name,/^intercept-[a-z0-9-]+$/)
  if(variant){
    const spec=comparison(read(input),read(fit),read(variant),+seed,+n)
    save('runs/s7/'+name+'-in.json',spec)
    console.log(schedule(spec).length*8,'games')
  }else{
    const result=report(read(input),read(fit))
    save('runs/s7/'+name+'.json',result)
    console.log(result.vsPilot)
  }
}
