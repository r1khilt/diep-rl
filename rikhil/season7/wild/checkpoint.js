// Check the entire generation boundary before using any archived elite.
// A legacy prefix lacks RNG state. Continue from it with an explicit fork
// of the search RNG while leaving the rollout layout cursor untouched.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {build} from '../builds.js'
import {familyOf} from './field.js'
import {config} from './shards.js'
import {digest} from '../matched.js'
export function inspect(q,name,shard,scale){
  const c=config(shard,scale)
  const {usage,history,leaders,bank,elite}=q
  assert.equal(q.name,name)
  for(const k of ['shard','seed','scale','family','generations'])assert.equal(q[k],c[k])
  assert.ok(Array.isArray(history)&&history.length>0&&history.length<=c.generations)
  assert.equal(q.done,history.length===c.generations)
  assert.equal(q.cursor,c.seed+history.length*(c.starts+c.deep))
  assert.equal(usage.jobs,2*history.length*(c.population*c.starts+c.keep*c.deep))
  assert.ok(Number.isSafeInteger(usage.ticks)&&usage.ticks>=usage.jobs)
  assert.ok(usage.ticks<=2*history.length*(c.population*c.starts*c.limit+c.keep*c.deep*c.check))
  assert.ok(Number.isFinite(usage.ms)&&usage.ms>=0)
  for(const r of history){
    assert.equal(familyOf(r.tank),c.family)
    assert.ok(Number.isFinite(r.fitness))
    assert.equal(r.record.games,c.deep*2)
    assert.equal(r.record.games,r.record.w+r.record.l+r.record.d)
  }
  function check(w){
    assert.equal(familyOf(w.build.tank),c.family)
    assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
    assert.ok(w.wild&&Object.values(w.wild).every(Number.isFinite))
  }
  assert.ok(Object.keys(leaders).length)
  for(const [tank,v] of Object.entries(leaders)){
    assert.equal(+tank,v.policy.build.tank)
    assert.ok(Number.isFinite(v.fitness))
    check(v.policy)
  }
  assert.deepEqual(q.best,Object.values(leaders).sort((a,b)=>b.fitness-a.fitness)[0].policy)
  assert.equal(elite.length,Math.max(2,Math.ceil(c.keep/2)))
  elite.forEach(check)
  assert.ok(bank.length<=24)
  for(const g of bank){
    assert.ok(Number.isSafeInteger(g.seed)&&g.seed>=c.seed&&g.seed<q.cursor)
    check(g.policy)
  }
  if(q.stream){
    const {seed,count}=q.stream
    assert.ok(seed===c.seed||seed===1560000000+shard*1000+q.forkAt)
    assert.ok(Number.isSafeInteger(count)&&count>0&&count<=20000000)
  }
  return q
}
export function loadShard(name,id){
  const path='runs/s7/'+name
  const complete=existsSync(file(path+'.json')),partial=!complete
  const q=read(path+(complete?'.json':'-partial.json'))
  assert.ok(q.name===name||q.name+'-'+id===name)
  inspect(q,q.name,id,q.scale)
  if(partial)assert.equal(q.done,false)
  return {data:q,partial:!q.done}
}
export function stream(c,prior){
  const forkAt=prior?.stream?prior.forkAt:prior?.history.length
  const state=prior?.stream?{...prior.stream}:{seed:forkAt?1560000000+c.shard*1000+forkAt:c.seed,count:0}
  const draw=rng(state.seed)
  for(let n=0;n<state.count;n++)draw()
  const random=()=>{state.count++;return draw()}
  return {random,state,forkAt}
}
export function continuation(c,name,prefix){
  if(!prefix)return {}
  if(!/^runs\/s7\/wild7[a-z0-9_-]+[.]json$/.test(prefix))throw Error('Expected a Wild prefix')
  const prior=inspect(read(prefix),name,c.shard,c.scale)
  assert.equal(prior.done,false)
  return {prior,parent:{rounds:prior.history.length,hash:digest(prior),jobs:prior.usage.jobs,ticks:prior.usage.ticks}}
}
