// Keep outcomes and durations from a four-way confirmation. This is
// independent of the much larger full-size forecast comparisons.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {report,comparison} from '../intercept/challenge.js'
import {recipe} from '../intercept/config.js'
import {compact} from '../contact/report.js'
import {recipe as contact} from '../contact/config.js'
import {signature} from '../intercept/shard.js'
import {config} from '../squint/config.js'
const run=k=>read('runs/s7/'+k+'.json')
const published=k=>read('season7/'+k+'.json')
export function archive(){
  const variant=run('intercept-robust'),raw=run('intercept-challenge')
  const input=comparison(recipe('pilot'),run('intercept-fit'),variant,1189700000,16)
  assert.deepEqual(input,run('intercept-challenge-in'))
  assert.deepEqual(input.models.Intercept.intercept.net,published('intercept/local').intercept.net)
  const {model,...diagnostic}=variant
  assert.deepEqual(diagnostic,published('intercept/additional').diagnostic)
  const data=report(input,raw)
  const {usage}=raw
  assert.equal(usage.jobs,Object.values(raw.records).flat().length)
  assert.equal(usage.ticks,Object.values(raw.records).flat().reduce((n,q)=>n+q.ticks,0))
  const records=Object.fromEntries(Object.entries(raw.records).map(([id,games])=>
    [id,games.map(g=>[g.result,g.ticks])]))
  save('season7/intercept/robust.json',model)
  save('season7/intercept/robust-test.json',{...data,hash:digest(input),limit:input.limit,records})
  const result=compact(contact('pilot'),run('contact-fit'),run('contact-replica'))
  const pilot=published('contact/pilot')
  assert.deepEqual(result.training,pilot.training)
  assert.equal(result.hash,pilot.hash)
  save('season7/contact/repeat.json',{hash:result.hash,...result.confirmation})
  const fit=run('squint-full-fit'),training=run('squint-full-training')
  const first=run('squint-full-confirm'),repeat=run('squint-full-challenge')
  const hash=signature(config(1281000000,4096,1050))
  for(const r of [fit,training,first,repeat])assert.equal(r.hash,hash)
  const {net,...rest}=fit
  assert.deepEqual(training,{...rest,by:training.by})
  save('season7/squint/scaled.json',{training,net,first,repeat})
}
if(import.meta.main)archive()
