// Independent two-seat tasks. Save the longest complete prefix only.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {availableParallelism} from 'node:os'
import {isMainThread,Worker,parentPort,workerData} from 'node:worker_threads'
import {read,file,save} from '../../season6/common.js'
import {build} from '../builds.js'
import {modes} from '../polar/bench.js'
import {digest} from '../matched.js'
import {collect} from './games.js'
export function schedule(c){
  const {pilot,n,part,parts,seed,bench,conditions,limit}=c
  assert.ok([n,part,parts,seed,limit].every(Number.isSafeInteger)&&n>0&&n<=512&&part>=0&&
    part<parts&&parts<=128&&seed>=1510000000&&limit>0&&limit<=1500)
  assert.equal(pilot.build.tank,42)
  const names=Object.keys(bench)
  assert.ok(names.length&&conditions.length&&new Set(conditions).size===conditions.length)
  assert.equal(new Set(Object.values(bench).map(digest)).size,names.length)
  for(const w of [pilot,...Object.values(bench)])assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
  const tasks=[]
  let count=0
  for(let i=0;i<n;i++)for(const rival of names)for(const mode of conditions){
    assert.ok(Object.hasOwn(modes,mode))
    // Rotate assignments by replicate so every worker sees every condition,
    // even when the number of workers and conditions have common factors.
    const cell=count%(names.length*conditions.length)
    if((cell+i)%parts===part)for(const seat of [0,1])tasks.push({seed:seed+count,rival,mode,seat})
    count++
  }
  assert.ok(tasks.length>0&&seed+count<1520000000)
  return tasks
}
if(!isMainThread&&workerData?.sextant){
  const c=workerData.sextant
  parentPort.on('message',q=>parentPort.postMessage(collect(q,c)))
}
export async function run(config,path){
  const tasks=schedule(config),hash=digest(config)
  const workers=Math.min(tasks.length,availableParallelism(),Number(process.env.S4_MAX_WORKERS||2))
  assert.ok(Number.isInteger(workers)&&workers>0)
  const rows=[],usage={jobs:0,ticks:0,ms:0,workers},start=performance.now()
  if(path&&existsSync(file(path))){
    const previous=read(path)
    assert.equal(previous.hash,hash)
    assert.ok(!previous.done)
    for(const row of previous.rows){
      const {seed,rival,mode,seat}=row
      assert.deepEqual(tasks[rows.length],{seed,rival,mode,seat})
      rows.push(row)
    }
    for(const {outcomes} of rows)for(const [,t] of outcomes){usage.jobs++;usage.ticks+=t}
    assert.equal(usage.jobs,previous.usage.jobs)
    assert.equal(usage.ticks,previous.usage.ticks)
    usage.ms=previous.usage.ms
  }
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{sextant:config}}))
  const before=usage.ms
  try{
    while(rows.length<tasks.length){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const batch=tasks.slice(rows.length,rows.length+workers*6),results=[]
      let next=0
      await Promise.all(pool.map(async w=>{
        while(next<batch.length){
          const i=next++
          w.postMessage(batch[i])
          const [out]=await once(w,'message')
          results[i]=out
        }
      }))
      for(const row of results)for(const [,t] of row.outcomes){usage.jobs++;usage.ticks+=t}
      rows.push(...results)
      usage.ms=before+Math.round(performance.now()-start)
      const done=rows.length===tasks.length
      if(path&&(done||rows.length%(workers*24)===0)){
        save(path,{hash,rows,usage,done})
        console.log('Sextant',rows.length,'of',tasks.length,'jobs',usage.jobs,'ticks',usage.ticks,'ms',usage.ms)
      }
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  return {hash,rows,usage,done:true}
}
if(isMainThread&&import.meta.main){
  const [name,config]=process.argv.slice(2)
  assert.match(name,/^sextant-[a-z0-9-]+$/)
  await run(read(config),'runs/s7/'+name+'.json')
}
