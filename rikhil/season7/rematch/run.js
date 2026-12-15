import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {createHash} from 'node:crypto'
import {save} from '../../season6/common.js'
import {compileAway} from '../away.js'
import {entrants,controls} from './weights.js'
import {recipes,plan} from './plan.js'
import {execute} from './sim.js'
import {archive} from './files.js'

if(!isMainThread){
  const {kind,limit,source}=workerData
  const play=execute(kind,limit,source)
  parentPort.on('message',job=>parentPort.postMessage(play(job)))
}else{
  const kind=process.argv[2]||'booster',recipe=recipes[kind]
  const ids=process.argv[3]?.split(',')??Object.keys(entrants)
  if(process.argv[3]&&!process.argv[4])throw Error('Give a new label after a partial entrant list')
  const path=archive(kind,process.argv[4])
  const jobs=plan(kind,ids),source=compileAway(),rows=[]
  const count=Math.min(3,availableParallelism(),+process.env.S4_MAX_WORKERS||3,+process.env.S4_WORKERS||3)
  const pool=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{kind,limit:recipe.limit,source}}))
  const usage={workers:count,jobs:0,ticks:0,ms:0}
  const hashes=Object.fromEntries(Object.entries({...entrants,...controls}).filter(([id])=>ids.includes(id)||id in controls)
    .map(([k,p])=>[k,createHash('sha256').update(JSON.stringify(p)).digest('hex')]))
  const persist=()=>save(path,{kind,recipe,ids,usage,hashes,rows})
  let k=0
  const start=performance.now()
  try{
    await Promise.all(pool.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage(jobs[i])
        const [row]=await once(w,'message')
        rows[i]={...jobs[i],...row}
        usage.ticks+=row.ticks
        usage.jobs++
        usage.ms=performance.now()-start
        if(usage.jobs%100===0||usage.jobs===10){
          console.log(kind,usage.jobs,jobs.length,Math.round(usage.ms/1000))
          persist()
        }
      }
    }))
    persist()
    console.log(kind,usage)
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
