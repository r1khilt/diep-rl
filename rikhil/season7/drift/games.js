import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {stress} from '../transfer/stress.js'
import {duel} from '../../season6/duel.js'
import {summarize} from '../league.js'

export const profiles={
 short:{inputTicks:1,viewTicks:1,jitterTicks:1},
 jitter:{inputTicks:2,viewTicks:2,jitterTicks:2},
 burst:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4},
 loss:{inputTicks:2,viewTicks:2,drop:.2},uneven:{inputTicks:3,viewTicks:1,jitterTicks:1,drop:.08,burst:2},
 fixed:{inputTicks:2,viewTicks:2},clean:{},half:{stride:2,inputTicks:2},sparse:{stride:2,inputTicks:2,drop:.08,burst:2}
}

export function run({seed,seat,condition,policies,limit}){
 const job={seed,seat,policies,limit}
 const g=condition==='lag'?duel({...job,condition}):stress({...job,condition:'standard',transport:profiles[condition]})
 return {seed,seat,condition,result:g.result,ticks:g.ticks,hp:g.hp,timeout:g.timeout}
}

if(!isMainThread)parentPort.on('message',job=>parentPort.postMessage(run(job)))

export function blocks(seed,n,modes,enemies){
 if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<1230000000||seed+n*modes.length*enemies.length>1240000000)
   throw Error('Invalid Drift schedule')
 let next=seed
 return modes.flatMap(condition=>enemies.map(enemy=>{
   if(condition!=='lag'&&!Object.hasOwn(profiles,condition))throw Error('Unknown profile')
   const q={seed:next,enemy,condition}
   next+=n
   return q
 }))
}

export function schedule(tasks,n){
 return tasks.flatMap(q=>Array.from({length:2*n},(_,i)=>({...q,seed:q.seed+(i>>1),seat:i%2})))
}

export async function withGames(roster,fn){
 const count=Math.min(Number(process.env.S4_MAX_WORKERS||2),Number(process.env.S4_WORKERS||Infinity),availableParallelism())
 if(!Number.isInteger(count)||count<1)throw Error('Worker count')
 const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url)))
 const usage={workers:count,jobs:0,ticks:0,ms:0}
 async function play(players,jobs,limit=1500){
   const start=performance.now(),groups=players.map(()=>[])
   let index=0
   await Promise.all(workers.map(async worker=>{
     while(index<players.length*jobs.length){
       const i=index++,a=Math.floor(i/jobs.length),b=i%jobs.length,q=jobs[b]
       if(!Object.hasOwn(roster,q.enemy))throw Error('Unknown rival')
       worker.postMessage({...q,policies:[players[a],roster[q.enemy]],limit})
       const [row]=await once(worker,'message')
       groups[a][b]={...row,enemy:q.enemy}
     }
   }))
   usage.ms+=performance.now()-start
   for(const rows of groups){
     const r=summarize(rows)
     usage.jobs+=r.games;usage.ticks+=r.ticks
   }
   return groups
 }
 try{return await fn(play,usage)}
 finally{await Promise.all(workers.map(w=>w.terminate()))}
}
