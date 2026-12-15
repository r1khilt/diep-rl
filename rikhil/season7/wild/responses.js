// Independent best-response searches against the Wild roster. Each worker
// runs one complete search at a time. Save complete shards as they arrive.
import assert from 'node:assert/strict'
import {workerData,isMainThread,parentPort} from 'node:worker_threads'
import {read} from '../../season6/common.js'
import {search,rank} from '../sextile/search.js'
import {modes} from '../sextile/probe.js'
import {runResponse,verifyResponse,unpackResponse} from './islands.js'
export const profiles={
  smoke:{start:1,count:1,gens:1,size:2,n:1},
  main:{start:1,count:14,gens:10,size:16,n:2}
}
const local=i=>'runs/s7/sextile-search-'+i+'.json'
const output=name=>'runs/s7/'+name+'.json'
const get=stage=>{
  assert.ok(Object.hasOwn(profiles,stage))
  return profiles[stage]
}
export function auditShard(stage,i,q){
  const {start,count,gens,size,n}=get(stage)
  assert.ok(Number.isInteger(i)&&i>=start&&i<start+count)
  const seed=1771000000+i*100000
  assert.deepEqual([q.shard,q.gens,q.size,q.n,q.seed,q.rounds.length],[i,gens,size,n,seed,gens])
  let jobs=0,ticks=0
  for(const [j,{data,ranking}] of q.rounds.entries()){
    const {players,rows,usage,config}=data
    assert.deepEqual(config,{seed:seed+j*1000,conditions:modes,n,limit:1200,enemies:['Rocketeer','RocketeerV0']})
    const names=Array.from({length:size},(_,k)=>'A'+k)
    assert.deepEqual(Object.keys(players),names)
    assert.deepEqual(Object.keys(rows),names)
    const before=[jobs,ticks]
    for(const games of Object.values(rows)){
      assert.equal(games.length,4*n*modes.length)
      for(const row of games){
        const [result,t,own,opp,changed]=row
        assert.ok(row.length===5&&row.every(Number.isFinite))
        assert.ok(Number.isInteger(t)&&t>0&&t<=config.limit)
        assert.ok(Number.isInteger(changed)&&changed>=0&&changed<=t)
        assert.equal(result,+(own>0)-+(opp>0))
        if(own>0&&opp>0)assert.equal(t,config.limit)
        jobs++;ticks+=t
      }
    }
    assert.deepEqual([jobs-before[0],ticks-before[1]],[usage.jobs,usage.ticks])
    assert.deepEqual(rank(data),ranking)
    if(j){
      const prev=q.rounds[j-1]
      for(const [k,{id}] of prev.ranking.slice(0,4).entries())
        assert.deepEqual(players['A'+k],prev.data.players[id])
    }
  }
  return {jobs,ticks}
}
const spec={get,local,auditShard,entry:import.meta.url,kind:'sextile'}
export const verify=(stage,data,partial=false)=>verifyResponse(spec,stage,data,partial)
export const train=(name,stage)=>runResponse(spec,name,stage)
export const unpack=stage=>unpackResponse(spec,stage)
if(!isMainThread&&workerData?.wildResponse){
  const stage=workerData.wildResponse
  const {gens,size,n}=get(stage)
  parentPort.on('message',i=>{
    search(i,gens,size,n)
    parentPort.postMessage(i)
  })
}
if(isMainThread&&import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['unpack','verify'].includes(op))
  console.log(op==='unpack'?unpack(stage):verify(stage,read(output('wild7-sextile-'+stage))))
}
