import assert from 'node:assert/strict'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {duel} from '../../season6/duel.js'
import {stress} from '../transfer/stress.js'
import {digest,groups,verify} from './protocol.js'
import {runtime} from './runtime.js'
import {record,seal,validateGroup,validateShard} from './records.js'

function play(spec,g){
  const rival=(g.panel==='breadth'?spec.breadth:spec.roster)[g.index]
  assert.equal(rival.id,g.enemy)
  const games=[]
  for(const link of g.links)for(const [i,p] of spec.players.entries())for(const seat of [0,1]){
    const task={seed:g.seed,seat,policies:[p.policy,rival.policy],limit:spec.limit,condition:g.condition}
    const game=link==='main'?duel(task):stress({...task,transport:spec.links[link]})
    games.push(record(g,link,i,seat,game))
  }
  const row=[g.id,g.seed,g.enemy,g.condition,games]
  validateGroup(g,row,spec.limit)
  return row
}
if(!isMainThread&&workerData?.series7Final){
  const {spec}=workerData
  parentPort.on('message',g=>parentPort.postMessage(play(spec,g)))
}

export function check(lock){
  const totals=verify(lock)
  assert.deepEqual(runtime(lock.spec.runtime.paths),lock.spec.runtime,'Changed simulator or actor source')
  return totals
}
// Choose independently of outcomes. This is an explicit replay command,
// never reached by either preview or the ordinary shard runner.
export function replay(lock,piece){
  check(lock)
  const plan=validateShard(lock,piece)
  const i=parseInt(digest([lock.hash,piece.part,'audit']).slice(0,12),16)%plan.length
  const row=play(lock.spec,plan[i])
  assert.deepEqual(row,piece.rows[i],'Fresh replay differs')
  return row[4].length
}
export async function run(lock,part,requested=2,progress=()=>{}){
  check(lock)
  const {hash,spec}=lock,plan=groups(spec,part)
  assert.ok(Number.isSafeInteger(requested)&&requested>0)
  const workers=Math.min(requested,availableParallelism(),plan.length)
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),
    {workerData:{series7Final:true,spec}}))
  const started=performance.now(),usage={workers,jobs:0,ticks:0,ms:0},rows=[]
  let next=0,finished=0
  try{
    await Promise.all(pool.map(async worker=>{
      while(next<plan.length){
        if(existsSync('runs/s7/STOP'))throw Error('Stopped')
        const i=next++
        worker.postMessage(plan[i])
        const [row]=await once(worker,'message')
        usage.ticks+=validateGroup(plan[i],row,spec.limit)
        usage.jobs+=row[4].length
        rows[i]=row
        usage.ms=performance.now()-started
        if(++finished%25===0||finished===plan.length)progress(usage)
      }
    }))
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  const piece=seal({hash,part,rows,usage,runtime:{node:process.version,platform:process.platform,arch:process.arch}})
  validateShard(lock,piece)
  return piece
}
if(import.meta.main&&isMainThread){
  const [name,path,id,hash]=process.argv.slice(2)
  const lock=JSON.parse(readFileSync(path))
  if(name==='--check'){
    const {starts,games,panels,shards}=check(lock)
    console.log({hash:lock.hash,starts,games,panels,shards})
  }else if(name==='--audit'){
    assert.equal(hash,lock.hash,'Supply the pinned lock digest')
    console.log('Verified replay games',replay(lock,JSON.parse(readFileSync(id))))
  }else{
    assert.match(name,/^final-[a-zA-Z0-9_-]+$/)
    assert.equal(hash,lock.hash,'Supply the pinned lock digest')
    const out='runs/s7/'+name+'.json'
    assert.ok(!existsSync(out),'Existing result')
    const piece=await run(lock,Number(id),Number(process.env.S4_MAX_WORKERS||2),u=>console.log(u.jobs,u.ticks,Math.round(u.ms)))
    writeFileSync(out,JSON.stringify(piece),{flag:'wx'})
    console.log('Validated shard',piece.part,piece.checksum)
  }
}
