// Search the Hunter and Predator matchups in separate deterministic islands.
import assert from 'node:assert/strict'
import {workerData,isMainThread,parentPort} from 'node:worker_threads'
import {rng} from '../../sim/engine.js'
import {read} from '../../season6/common.js'
import {evolve,rank,nextPool,environments} from '../auk/search.js'
import {players} from '../auk/hypotheses.js'
import {runResponse,verifyResponse,unpackResponse} from './islands.js'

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

if(!isMainThread&&workerData?.wildResponse){
  const {gens,size,n}=get(workerData.wildResponse)
  parentPort.on('message',i=>{
    evolve(i,gens,size,n)
    parentPort.postMessage(i)
  })
}
if(isMainThread&&import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['unpack','verify','resume'].includes(op))
  if(op==='resume')await runResponse(spec,'wild7-auk-'+stage,stage,true)
  console.log(op==='unpack'?unpack(stage):verify(stage,read('runs/s7/wild7-auk-'+stage+'.json')))
}
