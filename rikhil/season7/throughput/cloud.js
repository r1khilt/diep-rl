// Run paired workers concurrently, validating every measured outcome. Warmup
// games and trace replays are deliberately omitted from the usage counter.
import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {bench} from './benchmark.js'
import {verify} from './verify.js'
import {fixture} from './fixture.js'
import {availableParallelism} from 'node:os'

export async function measure(n=40,limit=1000,rounds=6,pairs=7){
  assert.ok([n,limit,rounds,pairs].every(v=>Number.isSafeInteger(v)&&v>0))
  assert.ok(pairs<=8&&n*rounds*pairs<=2000000&&rounds%2===0)
  const workers=2*Math.min(pairs,Math.max(1,Math.floor(availableParallelism()/2)))
  const usage={workers,jobs:0,ticks:0,ms:0}
  const started=performance.now()
  const traces=verify(fixture(1043150000,Math.min(n,80),limit))
  const report={}
  for(const variant of ['silent','indexed']){
    const begin=performance.now()
    const rows=await Promise.all(Array.from({length:workers/2},(_,i)=>
      bench(variant,n,limit,rounds,1043200000+i*n*rounds)))
    const sum=key=>rows.reduce((s,q)=>s+q[key],0)
    const ticks=sum('ticksPerArm'),jobs=sum('duelsPerArm')
    const stockMs=sum('stockMs'),trialMs=sum('trialMs')
    report[variant]={rows,ticks,jobs,stockMs,trialMs,ratio:stockMs/trialMs,wallMs:performance.now()-begin}
    usage.jobs+=2*jobs
    usage.ticks+=2*ticks
    usage.ms=performance.now()-started
    console.log(variant,usage.jobs,usage.ticks,stockMs/trialMs)
  }
  return {traces,report,usage}
}
if(import.meta.main){
  const [name,...args]=process.argv.slice(2)
  assert.match(name,/^throughput-[a-z0-9-]+$/)
  save('runs/s7/'+name+'.json',await measure(...args.map(Number)))
}
