// Roll out matched groups. Jobs for one update use a single frozen snapshot.
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {isMainThread,Worker,workerData,parentPort} from 'node:worker_threads'
import {read} from '../../season6/common.js'
import {WIDTH} from '../memory/observe.js'
import {schedule} from './recipe.js'
import {game} from './game.js'
import {digest} from '../matched.js'

if(!isMainThread&&workerData?.tiller){
  const spec=workerData.tiller
  let policy
  parentPort.on('message',q=>{
    if(q.network){
      policy={stride:spec.stride,network:q.network}
      return
    }
    parentPort.postMessage(game(spec,q,policy,true))
  })
}
export function pack(spec,rows){
  const group=spec.group,frame=WIDTH+4,lengths=rows.map(r=>r.decisions.length)
  assert.equal(rows.length,spec.starts*2*group)
  const samples=lengths.reduce((s,v)=>s+v,0),floats=new Float32Array(samples*frame)
  const usage={jobs:rows.length,ticks:0,samples,active:0,w:0,l:0,d:0,informative:0}
  let offset=0
  for(const [i,g] of rows.entries()){
    const start=i-i%group,first=rows[start],entry=g.decisions[0]
    assert.deepEqual(entry?.features,first.decisions[0]?.features)
    assert.equal(entry?.t,first.decisions[0]?.t)
    if(!entry)assert.deepEqual(g,first)
    if(i===start&&rows.slice(i,i+group).some(q=>q.result!==first.result))usage.informative++
    usage.ticks+=g.ticks
    usage.active+=+(lengths[i]>0)
    usage[g.result>0?'w':g.result<0?'l':'d']++
    for(const q of g.decisions){
      floats.set(q.features,offset)
      floats.set([q.code,q.logp,q.value,q.reward],offset+WIDTH)
      offset+=frame
    }
  }
  assert.equal(offset,floats.length)
  return {lengths,usage,frame,binary:Buffer.from(floats.buffer).toString('base64')}
}
export async function host(spec,workers,input,send){
  assert.ok(Number.isInteger(workers)&&workers>0&&workers<=Math.min(availableParallelism(),16))
  const pool=workers===1?[]:Array.from({length:workers},()=>new Worker(new URL(import.meta.url),
    {workerData:{tiller:spec}}))
  try{
    for await(const line of input){
      const {update,network}=JSON.parse(line)
      const tasks=schedule(spec,update),rows=[]
      let next=0
      if(!pool.length){
        for(const q of tasks)rows.push(game(spec,q,{network,stride:spec.stride},true))
      }else await Promise.all(pool.map(async w=>{
        w.postMessage({network})
        while(next<tasks.length){
          const i=next++
          w.postMessage(tasks[i])
          const [g]=await once(w,'message')
          rows[i]=g
        }
      }))
      send({update,schedule:digest(tasks),...pack(spec,rows)})
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
if(isMainThread&&import.meta.main){
  const [path,n]=process.argv.slice(2)
  const input=createInterface({input:process.stdin})
  await host(read(path),+n,input,value=>process.stdout.write(JSON.stringify(value)+'\n'))
}
