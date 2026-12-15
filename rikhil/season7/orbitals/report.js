import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {analyze,packet,schedule,core} from './evaluate.js'
import {interval} from '../stats.js'
import {blockSummary} from './audit.js'
import {signature} from './shard.js'
import {recipe} from './config.js'

export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function summary({model,static:control,...details}){
  return {...details,modelHash:digest(model),staticHash:digest(control)}
}
// Only two starts per field cell in the pilot. As a sensitivity check,
// keep mode fixed and let the mix of opponents vary in each resample.
export function sensitivity(spec,returns){
  const games=schedule(spec).flatMap(t=>[0,1].map(seat=>({...t,seat})))
  const records=Object.fromEntries(Object.entries(returns).map(([name,rows])=>{
    assert.equal(rows.length,games.length)
    return [name,games.map((g,i)=>({...g,result:rows[i]}))]
  }))
  const masks={field:g=>g.panel==='field',mirror:g=>core.includes(g.enemy)}
  return Object.fromEntries(Object.keys(records).filter(k=>k!=='Orbitals').map(k=>[k,
    Object.fromEntries(Object.entries(masks).map(([name,mask])=>[name,
      interval(records.Orbitals.filter(mask),records[k].filter(mask),4000,spec.seed)]))]))
}
export function compact(c,one,two,evaluation,cost,audit){
  assert.equal(evaluation.done,true)
  const {seed,n,extra,limit,records,usage}=evaluation
  const spec=packet(c,one,two,seed,n,extra,limit)
  const stats=analyze(spec,records)
  assert.deepEqual(stats,evaluation.stats)
  assert.equal(usage.jobs,schedule(spec).length*10)
  assert.equal(usage.ticks,Object.values(records).flat().reduce((s,g)=>s+g.ticks,0))
  assert.deepEqual(one.usage,two.usage.prior)
  if(audit){
    assert.equal(audit.hash,signature({c:recipe('pilot'),model:two.model}))
    assert.equal(audit.usage.jobs,audit.blocks.length*2)
    assert.equal(audit.usage.ticks,audit.blocks.reduce((s,b)=>s+b.ticks,0))
    assert.deepEqual(audit.metrics,blockSummary(audit.blocks,audit.repeats))
  }
  const returns=Object.fromEntries(Object.entries(records).map(([k,gs])=>[k,gs.map(g=>g.result)]))
  const {modes,train,held}=spec
  const confirmation={seed,n,extra,limit,train,held,modes,usage,stats,returns,sensitivity:sensitivity(spec,returns)}
  return {one:summary(one),two:summary(two),confirmation,cost,audit}
}
if(import.meta.main){
  const dir='season7/orbitals/work/'
  const [name='local',config=dir+'config2.json',first=dir+'fit1.json',second=dir+'fit2.json',
    results=dir+'confirm.json',timing=name==='local'?dir+'cost.json':undefined]=process.argv.slice(2)
  const c=read(config),one=read(first),two=read(second)
  const q=compact(c,one,two,read(results),timing?read(timing):undefined,
    name==='local'?read(dir+'audit.json'):undefined)
  if(name==='local'){
    assert.equal(c.size,'pilot')
    save('season7/orbitals/local.json',two.model)
    save('season7/orbitals/pilot.json',q)
  }else{
    assert.match(name,/^orbitals-[a-z0-9-]+$/)
    save('runs/s7/'+name+'.json',q)
  }
  for(const [k,v] of Object.entries(q.confirmation.stats)){
    console.log(k,'field',v.field,'mirror',v.mirror,'held',v.held)
  }
}
