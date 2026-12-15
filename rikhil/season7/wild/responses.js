// Independent best-response searches against the Wild roster. Each worker
// runs one complete search at a time. Save complete shards as they arrive.
import assert from 'node:assert/strict'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {search,rank} from '../sextile/search.js'
import {modes} from '../sextile/probe.js'
import {digest} from '../matched.js'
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
export function verify(stage,data,partial=false){
  const {start,count}=get(stage)
  const key='wild7-sextile-'+stage
  assert.equal(data.name,key)
  const ids=Object.keys(data.shards)
  const complete=ids.length===count
  assert.equal(data.done,complete)
  assert.ok(partial||complete)
  let jobs=0,ticks=0
  for(const id of ids){
    assert.ok(String(Number(id))===id)
    const d=auditShard(stage,+id,data.shards[id])
    jobs+=d.jobs;ticks+=d.ticks
  }
  if(complete)for(let i=start;i<start+count;i++)assert.ok(data.shards[i])
  assert.deepEqual([jobs,ticks],[data.usage.jobs,data.usage.ticks])
  return {jobs,ticks}
}
if(!isMainThread&&workerData?.wildResponse){
  const stage=workerData.wildResponse
  const {gens,size,n}=get(stage)
  parentPort.on('message',i=>{
    search(i,gens,size,n)
    parentPort.postMessage(i)
  })
}
export async function train(name,stage){
  const {start,count}=get(stage)
  assert.equal(name,'wild7-sextile-'+stage)
  const cap=Number(process.env.S4_MAX_WORKERS||1)
  assert.ok(Number.isSafeInteger(cap)&&cap>0)
  const workers=Math.min(cap,availableParallelism(),count)
  const path=output(name)
  const data=existsSync(file(path))?read(path):{name,done:false,shards:{},usage:{workers,jobs:0,ticks:0,ms:0}}
  verify(stage,data,true)
  if(data.done)return data
  const ids=Array.from({length:count},(_,i)=>start+i).filter(i=>!data.shards[i])
  if(ids.some(i=>existsSync(file(local(i)))))throw Error('Use a clean directory for these shards')
  const previous=data.usage.ms,then=Date.now()
  const pool=Array.from({length:Math.min(ids.length,workers)},()=>new Worker(new URL(import.meta.url),
    {workerData:{wildResponse:stage},stdout:true}))
  let next=0
  try{
    await Promise.all(pool.map(async w=>{
      w.stdout.resume()
      while(next<ids.length&&!existsSync(file('runs/s7/STOP'))){
        const i=ids[next++]
        w.postMessage(i)
        const [id]=await once(w,'message')
        assert.equal(id,i)
        const q=read(local(i)),u=auditShard(stage,i,q)
        data.shards[i]=q
        data.usage.jobs+=u.jobs;data.usage.ticks+=u.ticks
        data.usage.ms=Date.now()-then+previous
        data.done=Object.keys(data.shards).length===count
        save(path,data)
        console.log('Wild response',i,data.usage.jobs,data.usage.ticks,data.usage.ms)
      }
    }))
    verify(stage,data)
    return data
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
export function unpack(stage){
  assert.equal(stage,'main')
  const data=read(output('wild7-sextile-'+stage)),usage=verify(stage,data)
  for(const [id,q] of Object.entries(data.shards)){
    const path=local(id)
    if(existsSync(file(path)))assert.equal(digest(read(path)),digest(q))
    else save(path,q)
  }
  return usage
}
if(isMainThread&&import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['unpack','verify'].includes(op))
  console.log(op==='unpack'?unpack(stage):verify(stage,read(output('wild7-sextile-'+stage))))
}
