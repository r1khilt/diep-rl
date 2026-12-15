import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {runner} from '../fairness/round.js'
import {read} from '../../season6/common.js'
import {Squall,describe} from './arena.js'
if(!isMainThread){
  let run
  parentPort.on('message',msg=>{
    if(msg.players)run=runner(msg.players,msg.limit,false)
    else parentPort.postMessage(run(msg))
  })
}
export async function native(players,roster,seed,n,limit){
  const jobs=[]
  if(!Number.isInteger(seed)||seed<1030000000||!Number.isInteger(n)||n<1||seed+n>1040000000)throw Error('Invalid Flank seed')
  for(const a of Object.keys(players))for(const b of Object.keys(roster))for(let i=0;i<n;i++)
    for(const seat of [0,1])jobs.push({a,b,seed:seed+i,seat})
  const workers=Math.max(1,Math.min(3,+process.env.S4_MAX_WORKERS||3,+process.env.S4_WORKERS||3))
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  let k=0
  const started=performance.now(),rows=[]
  try{
    await Promise.all(pool.map(async w=>{
      w.postMessage({players:{...players,...roster},limit})
      while(k<jobs.length){
        const j=k++
        w.postMessage(jobs[j])
        const [r]=await once(w,'message')
        rows[j]={...r,enemy:r.b}
      }
    }))
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  const usage={workers,jobs:rows.length,ticks:rows.reduce((s,r)=>s+r.ticks,0),ms:performance.now()-started}
  const unique={}
  for(const r of rows){
    const start=JSON.stringify([r.side,r.starts])
    if((unique[r.seed]??=start)!==start)throw Error('Start mismatch')
  }
  const results=Object.entries(players).map(([id,player])=>{
    const games=rows.filter(g=>g.a===id)
    return {id,player,stats:describe(games),outcomes:games.map(g=>g.result)}
  })
  return {seed,n,limit,field:Object.keys(roster),usage,results}
}
if(import.meta.main&&isMainThread){
  const players=Object.fromEntries(read('season7/flank/probe.json').results.slice(0,6).map(r=>[r.id,r.player]))
  const result=await native(players,{Squall},1030030000,6,1500)
  console.log(JSON.stringify(result))
}
