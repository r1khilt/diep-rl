// Portable entry. The policies are materialized locally, so the collector
// has no dependency on Wild's training archives or auxiliary JSON files.
import assert from 'node:assert/strict'
import {isMainThread,Worker,workerData,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {read,save,file} from '../../season6/common.js'
import {jobs,collect} from './engine.js'
export const hash=c=>createHash('sha256').update(JSON.stringify(c)).digest('hex')
export const key=(q,phase)=>q.id+'-'+(phase==='train'?q.i:0)
if(!isMainThread&&workerData?.compassAim){
 const {phase,policies,limit}=workerData.compassAim
 parentPort.on('message',q=>parentPort.postMessage(collect(q,policies[key(q,phase)],limit)))
}
export async function run(c,path){
 const {phase,rep,n,part,parts,limit}=c
 assert.ok(c.version===1&&Number.isInteger(limit)&&limit>0&&limit<=1500)
 const plan=jobs(phase,rep,n,part,parts)
 const size=Math.min(14,Number(process.env.S4_MAX_WORKERS||2),plan.length)
 assert.ok(Number.isInteger(size)&&size>=1)
 const workers=Array.from({length:size},()=>new Worker(new URL(import.meta.url),{workerData:{compassAim:c}}))
 const start=performance.now(),usage={jobs:0,ticks:0,workers:size,ms:0},rows=[]
 let next=0,completed=0,active=0
 const signature=hash(c)
 const checkpoint=done=>{
   usage.ms=Math.round(performance.now()-start)
   const chunk={phase,rep,n,part,parts,limit,games:usage.jobs,ticks:usage.ticks,active,rows}
   const data={signature,done,usage,chunk}
   if(path)save(path,data)
   console.log(phase,part,completed,plan.length,usage.jobs,usage.ticks,usage.ms)
   return data
 }
 try{
   await Promise.all(workers.map(async w=>{
     while(next<plan.length){
       if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
       const i=next++
       w.postMessage(plan[i])
       const [r]=await once(w,'message')
       rows[i]=r
       completed++
       usage.jobs+=r.rows.length
       usage.ticks+=r.rows.reduce((s,x)=>s+x[1],0)
       if(r.x)active++
       if(completed%(16*size)===0)checkpoint(false)
     }
   }))
   assert.equal(completed,plan.length)
   return checkpoint(true)
 }finally{await Promise.all(workers.map(w=>w.terminate()))}
}
if(isMainThread&&import.meta.main){
 const name=process.argv[2]
 assert.match(name,/^compassaim-[a-z0-9-]+$/)
 await run(read('runs/s7/'+name+'-in.json'),'runs/s7/'+name+'.json')
}
