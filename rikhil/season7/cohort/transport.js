// Large frozen controllers are sent to each worker once per island.
// A ranking call then needs only the new candidates and integer indices.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {duel} from '../../season6/duel.js'
import {stress} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {delayed} from '../tern/feeds.js'
import {soloFeeds} from '../orion/feeds.js'

export const trainingFeeds=['half','near','lag3','lag7','thin','burst','loss','uneven']
export const handicaps=['arenaTwo','arenaEight','arenaLoss','soloBurst','soloJitter']
export function simulate({seed,seat,condition,limit},actor,rival){
  const params={seed,seat,limit,condition,policies:[actor,rival]}
  const shift=trainingFeeds.includes(condition)?modes[condition]??delayed[condition]:
    handicaps.includes(condition)?soloFeeds[condition]:null
  const g=shift?stress({...params,...shift}):duel(params)
  return {seed,seat,condition,limit,result:g.result,ticks:g.ticks,timeout:g.timeout,hp:g.hp}
}

if(!isMainThread&&workerData?.island){
  const bank=workerData.island
  let players
  parentPort.on('message',q=>{
    if(q.players){players=q.players;return}
    parentPort.postMessage(simulate(q,players[q.i],bank[q.j]))
  })
}

export async function withBank(run,requested,rivals){
  const n=Math.min(requested,Number(process.env.S4_WORKERS||requested),Number(process.env.S4_MAX_WORKERS||5),
    Math.max(1,availableParallelism()-(process.env.S4_DEDICATED==='1'?0:2)))
  assert.ok(Number.isSafeInteger(n)&&n>=1&&n<=16)
  const frozen=Object.values(rivals),indices=new Map(frozen.map((w,i)=>[w,i]))
  const pool=[]
  const usage={workers:n,jobs:0,ticks:0,ms:0}
  async function play(tasks){
    const start=performance.now(),actors=new Map()
    const jobs=tasks.map(({policies:[actor,rival],seed,seat,limit,condition})=>{
      if(!actors.has(actor))actors.set(actor,actors.size)
      assert.ok(indices.has(rival),'Unregistered island opponent')
      return {i:actors.get(actor),j:indices.get(rival),seed,seat,limit,condition}
    })
    let index=0
    const players=[...actors.keys()],out=new Array(jobs.length)
    await Promise.all(pool.map(async worker=>{
      worker.postMessage({players})
      while(index<jobs.length){
        const k=index++
        worker.postMessage(jobs[k])
        const [row]=await once(worker,'message')
        out[k]=row
      }
    }))
    usage.jobs+=out.length
    usage.ticks+=out.reduce((n,q)=>n+q.ticks,0)
    usage.ms+=performance.now()-start
    return out
  }
  try{
    for(let i=0;i<n;i++)pool.push(new Worker(new URL(import.meta.url),{workerData:{island:frozen}}))
    await run(play,usage)
    return usage
  }finally{
    await Promise.all(pool.map(w=>w.terminate()))
  }
}
