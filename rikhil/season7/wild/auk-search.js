// Search the Hunter and Predator matchups in separate deterministic islands.
import assert from 'node:assert/strict'
import {workerData,isMainThread,parentPort} from 'node:worker_threads'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {evolve,rank,nextPool,environments} from '../auk/search.js'
import {players} from '../auk/hypotheses.js'
import {runResponse,verifyResponse,unpackResponse,resumeState} from './islands.js'

export const profiles={
  smoke:{start:1,count:1,gens:1,size:2,n:1},
  main:{start:1,count:14,gens:11,size:20,n:1}
}
function get(stage){
  assert.ok(Object.hasOwn(profiles,stage))
  return profiles[stage]
}
export function auditShard(stage,i,q){
  const {start,count,gens,size,n}=get(stage)
  assert.ok(Number.isSafeInteger(i)&&i>=start&&i<start+count)
  const seed=1941000000+i*100000,r=rng(seed)
  assert.deepEqual([q.seed,q.shard,q.gens,q.size,q.n,q.rounds.length],[seed,i,gens,size,n,gens])
  let elite=Object.values(players).filter(Boolean),jobs=0,ticks=0
  for(const [g,{data,ranking}] of q.rounds.entries()){
    const {config,rows,usage}=data,expected=nextPool(elite,g,r,size)
    const conditions=environments(g,i)
    assert.deepEqual(config,{seed:seed+1000*g,conditions,n,limit:1250,enemies:['Hunter','Predator','Arc','Kite']})
    assert.deepEqual(data.players,expected)
    assert.deepEqual(Object.keys(rows),Object.keys(expected))
    const before=[jobs,ticks]
    for(const games of Object.values(rows)){
      assert.equal(games.length,n*8*conditions.length)
      for(const row of games){
        const [result,t,own,foe,changed]=row
        assert.ok(row.length===5&&row.every(Number.isFinite))
        assert.ok(Number.isSafeInteger(t)&&t>0&&t<=config.limit)
        assert.ok(Number.isSafeInteger(changed)&&changed>=0&&changed<=t)
        assert.equal(result,+(own>0)-+(foe>0))
        if(own>0&&foe>0)assert.equal(t,config.limit)
        jobs++
        ticks+=t
      }
    }
    assert.deepEqual([jobs-before[0],ticks-before[1]],[usage.jobs,usage.ticks])
    assert.deepEqual(rank(data),ranking)
    elite=ranking.slice(0,5).map(({id})=>expected[id])
  }
  return {jobs,ticks}
}
const spec={get,local:i=>'runs/s7/auk-search-'+i+'.json',kind:'auk',auditShard,entry:import.meta.url}
export const train=(name,stage)=>runResponse(spec,name,stage)
export const verify=(stage,data,partial=false)=>verifyResponse(spec,stage,data,partial)
export const unpack=stage=>unpackResponse(spec,stage)

// A worker can have finished and saved its own file just before the
// coordinator failed to append it. Require a fully verified shard and
// its verified prefix. Never replace a partial shard or double count it.
export function appendFinished(stage,data,i,q){
  verify(stage,data,true)
  assert.ok(!data.done&&!Object.hasOwn(data.shards,i))
  const {jobs,ticks}=auditShard(stage,i,q)
  const shards={...data.shards,[i]:q}
  const usage={...data.usage,jobs:data.usage.jobs+jobs,ticks:data.usage.ticks+ticks}
  // Record worker time separately. Missing coordinator wall time cannot
  // be inferred by summing durations of concurrently running shards.
  const elapsed=q.rounds.reduce((s,r)=>s+r.data.usage.ms,0)
  assert.ok(Number.isSafeInteger(elapsed)&&elapsed>=0)
  usage.recoveredWorkerMs=(usage.recoveredWorkerMs??0)+elapsed
  const next={...data,usage,shards,done:Object.keys(shards).length===get(stage).count}
  verify(stage,next,true)
  return next
}
function recover(stage,i){
  const root='runs/s7/wild7-auk-'+stage
  const path=root+'.json',prefix=read(root+'-partial.json')
  const local=resumeState(spec,stage,prefix,read(path))
  const combined=appendFinished(stage,local,i,read(spec.local(i)))
  resumeState(spec,stage,prefix,combined)
  save(path,combined)
  assert.deepEqual(read(path),combined)
  return combined.usage
}

if(!isMainThread&&workerData?.wildResponse){
  const {gens,size,n}=get(workerData.wildResponse)
  parentPort.on('message',i=>{
    evolve(i,gens,size,n)
    parentPort.postMessage(i)
  })
}
if(isMainThread&&import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['unpack','verify','resume','recover'].includes(op))
  if(op==='recover')console.log(recover(stage,Number(process.argv[4])))
  if(op==='resume')await runResponse(spec,'wild7-auk-'+stage,stage,true)
  if(op!=='recover')console.log(op==='unpack'?unpack(stage):verify(stage,read('runs/s7/wild7-auk-'+stage+'.json')))
}
