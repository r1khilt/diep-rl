// Shared worker coordination for independent Wild response searches.
// Workers own one file per shard. Only the coordinator writes the bundle.
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
const output=name=>'runs/s7/'+name+'.json'
export function verifyResponse(spec,stage,data,partial=false){
  const {get,kind,auditShard}=spec
  const {start,count}=get(stage)
  const key='wild7-'+kind+'-'+stage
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
// Keep the downloaded partial bundle immutable. If a subsequent local
// run also stopped, accept it only as a verified extension of the bundle.
export function resumeState(spec,stage,prefix,local){
  verifyResponse(spec,stage,prefix,true)
  assert.ok(!prefix.done&&Object.keys(prefix.shards).length>0)
  if(!local)return prefix
  verifyResponse(spec,stage,local,true)
  for(const [i,q] of Object.entries(prefix.shards)){
    assert.ok(local.shards[i],'Missing downloaded shard '+i)
    assert.equal(digest(local.shards[i]),digest(q),'Changed downloaded shard '+i)
  }
  return local
}
export async function runResponse(spec,name,stage,resume=false){
  const {get,kind,auditShard,local,entry}=spec
  const {start,count}=get(stage)
  assert.equal(name,'wild7-'+kind+'-'+stage)
  const cap=Number(process.env.S4_MAX_WORKERS||1)
  assert.ok(Number.isSafeInteger(cap)&&cap>0)
  const workers=Math.min(cap,availableParallelism(),count)
  const path=output(name)
  const found=existsSync(file(path))?read(path):null
  const data=resume?resumeState(spec,stage,read(output(name+'-partial')),found):
    found??{name,done:false,shards:{},usage:{workers,jobs:0,ticks:0,ms:0}}
  verifyResponse(spec,stage,data,true)
  if(data.done)return data
  const ids=Array.from({length:count},(_,i)=>start+i).filter(i=>!data.shards[i])
  if(resume){
    console.log('Verified',data.usage.jobs,'saved games. Remaining shards',ids)
    data.usage.workers=Math.max(data.usage.workers,Math.min(workers,ids.length))
  }
  if(ids.some(i=>existsSync(file(local(i)))))throw Error('Use a clean directory for these shards')
  const previous=data.usage.ms,then=Date.now()
  const pool=Array.from({length:Math.min(ids.length,workers)},()=>new Worker(new URL(entry),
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
    verifyResponse(spec,stage,data)
    return data
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
export function unpackResponse(spec,stage){
  const {kind,local}=spec
  assert.equal(stage,'main')
  const data=read(output('wild7-'+kind+'-'+stage)),usage=verifyResponse(spec,stage,data)
  for(const [id,q] of Object.entries(data.shards)){
    const path=local(id)
    if(existsSync(file(path)))assert.equal(digest(read(path)),digest(q))
    else save(path,q)
  }
  return usage
}
