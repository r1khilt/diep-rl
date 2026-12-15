// Pair each existing full-rate camera start with three transport changes.
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {read} from '../../season6/common.js'
import {describe,Squall} from './arena.js'
import {Flank} from './lock.js'
const primary=read('season7/flank/primary.json')
const {limit,seed,n}=primary
const profiles={delay:{inputTicks:2},stride:{stride:2},both:{inputTicks:2,stride:2}}
const workerData={players:{Flank},bench:{Squall},profiles,limit}
const size=Math.min(3,+process.env.S4_MAX_WORKERS||3,+process.env.S4_WORKERS||3)
const workers=Array.from({length:size},()=>new Worker(new URL('../transfer/stress-run.js',import.meta.url),{workerData}))
const start=performance.now(),results={},usage={workers:size,jobs:0,ticks:0,ms:0}
try{
  for(const mode of ['both','stride','delay']){
    const base=primary.rows.map(r=>({...r,enemy:'Squall'}))
    const rows=[]
    let k=0
    await Promise.all(workers.map(async w=>{
      while(k<base.length){
        const i=k++
        const {seed,seat,condition}=base[i]
        w.postMessage({seed,seat,condition,id:'Flank',enemy:'Squall',mode})
        const [row]=await once(w,'message')
        rows[i]=row
        usage.jobs++
        usage.ticks+=row.ticks
      }
    }))
    const stats=describe(rows,base)
    console.error(mode,stats.total)
    results[mode]={stats,outcomes:rows.map(r=>r.result)}
  }
}finally{await Promise.all(workers.map(w=>w.terminate()))}
usage.ms=performance.now()-start
console.log(JSON.stringify({seed,n,limit,profiles,usage,results}))
