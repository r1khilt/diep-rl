import assert from 'node:assert/strict'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {cpus} from 'node:os'
import {save} from '../../season6/common.js'
import {fixture} from './fixture.js'
import {laboratory} from './lab.js'

if(!isMainThread){
  const labs=new Map()
  parentPort.on('message',({seed,n,limit,mode})=>{
    if(!labs.has(mode)){
      const run=laboratory(mode)
      for(const job of fixture(1041020000,8,420))run(job)
      labs.set(mode,run)
    }
    const jobs=fixture(seed,n,limit),run=labs.get(mode)
    const begin=performance.now()
    const rows=jobs.map(job=>run(job))
    parentPort.postMessage({rows,mode,ms:performance.now()-begin})
  })
}

export async function bench(variant='silent',n=20,limit=640,rounds=4,first=1041100000){
  assert.ok(['silent','indexed'].includes(variant))
  assert.ok(Number.isInteger(rounds)&&rounds>0&&rounds%2===0&&rounds*n<=2000000)
  const workers=[0,1].map(()=>new Worker(new URL(import.meta.url)))
  const play=async(seed,n,limit,swap)=>{
    const modes=['stock',variant]
    if(swap)modes.reverse()
    const out=await Promise.all(workers.map(async(w,i)=>{
      w.postMessage({seed,n,limit,mode:modes[i]})
      const [value]=await once(w,'message')
      return value
    }))
    if(swap)out.reverse()
    const [base,candidate]=out
    assert.deepEqual(base.rows,candidate.rows)
    const ticks=base.rows.reduce((s,r)=>s+r.ticks,0)
    return {seed,swap,ticks,stockMs:base.ms,trialMs:candidate.ms,speedup:base.ms/candidate.ms}
  }
  const pairs=[]
  try{
    // Initialize both implementations in both workers. Timed rounds run
    // concurrently, swapping the worker assignments every round.
    for(const swap of [false,true])await play(1041020100,5,160,swap)
    for(let i=0;i<rounds;i++){
      const q=await play(first+i*n,n,limit,!!(i%2))
      pairs.push(q)
      console.log(q)
    }
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
  const total=key=>pairs.reduce((s,q)=>s+q[key],0)
  const ticks=total('ticks'),stockMs=total('stockMs'),trialMs=total('trialMs')
  return {platform:process.platform,cpu:cpus()[0].model,node:process.version,n,limit,rounds,variant,
    duelsPerArm:n*rounds,ticksPerArm:ticks,stockMs,trialMs,stockHz:ticks*1000/stockMs,
    trialHz:ticks*1000/trialMs,speedup:stockMs/trialMs,pairs}
}
if(isMainThread&&import.meta.main){
  const args=process.argv.slice(2)
  const name=args[0]?.startsWith('throughput-')?args.shift():null
  if(name)assert.match(name,/^throughput-[a-z0-9-]+$/)
  const q=await bench(args[0],...args.slice(1).map(Number))
  console.log(q.speedup)
  save('runs/s7/'+(name??'throughput-'+q.variant)+'.json',q)
}
