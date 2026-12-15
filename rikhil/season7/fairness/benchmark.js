import {isMainThread,Worker,workerData,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {save} from '../../season6/common.js'
import {compileAway} from '../away.js'
import {schedule,runner,report,roster} from './round.js'

if(!isMainThread){
  const {players,limit,settle,source}=workerData
  const run=runner(players,limit,settle,source)
  parentPort.on('message',job=>parentPort.postMessage(run(job)))
}else{
  const [name='fairness-smoke',start='845000000',rep='1',size='8',cap='2250',flags='native']=process.argv.slice(2)
  if(!/^fairness[\w.-]*$/.test(name)||!['native','settled'].includes(flags))throw Error('Invalid benchmark options')
  const seed=Number(start),n=Number(rep),limit=Number(cap),settle=flags==='settled',players=roster(Number(size))
  const jobs=schedule(seed,n,players),rows=[],source=compileAway()
  const workers=Math.max(1,Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS)||2,Number(process.env.S4_WORKERS)||Infinity))
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{players,limit,settle,source}}))
  const usage={workers,jobs:0,ticks:0,ms:0},t0=Date.now(),path='runs/s7/'+name+'.json'
  let i=0
  try{
    await Promise.all(pool.map(async worker=>{
      while(i<jobs.length){
        const j=i++
        worker.postMessage(jobs[j])
        ;[rows[j]]=await once(worker,'message')
        usage.jobs++;usage.ticks+=rows[j].ticks
        if(usage.jobs%100===0)console.log(usage.jobs,'/',jobs.length,'ticks',usage.ticks)
      }
    }))
    const reports=report(rows,jobs,seed)
    usage.ms=Date.now()-t0
    console.table(Object.entries(reports).map(([id,{w,l,d,points}])=>({id,w,l,d,points})).sort((a,b)=>b.points-a.points))
    console.log(usage)
    save(path,{seed,n,limit,settle,players,reports,rows,usage})
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
