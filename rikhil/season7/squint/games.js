import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {file} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {build} from '../builds.js'
import {createSquint} from './index.js'

export const profiles={
 short:{inputTicks:1,viewTicks:1,jitterTicks:1},
 jitter:{inputTicks:2,viewTicks:2,jitterTicks:2},
 burst:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4},
 loss:{inputTicks:2,viewTicks:2,drop:.2},uneven:{inputTicks:3,viewTicks:1,jitterTicks:1,drop:.08,burst:2},
 fixed:{inputTicks:2,viewTicks:2},clean:{},half:{stride:2,inputTicks:2},sparse:{stride:2,inputTicks:2,drop:.08,burst:2},
 half0:{stride:2},half4:{stride:2,inputTicks:2,viewTicks:2}
}
export function adapter(weights,side){
 const {squint,...rest}=weights
 const base=createAgent(rest,side)
 return squint?createSquint(weights,side,base):base
}

let make
export function run({seed,seat,condition,enemy,actor},players,roster,limit){
 if(!Object.hasOwn(profiles,condition)||![0,1].includes(seat)||seed<1280000000||seed>=1290000000||
   !Number.isSafeInteger(seed)||!Number.isSafeInteger(limit)||limit<1||limit>1500)throw Error('Invalid Squint match')
 const transport=profiles[condition],{inputTicks,viewTicks,jitterTicks}=profile(transport)
 const order=a=>seat?[a[1],a[0]]:a
 const policies=order([players[actor],roster[enemy]])
 const builds=policies.map(w=>build(w.build.tank,w.build.stats))
 const sim=(make??=duelWorker())({...options(seed,'standard'),inputTicks,viewTicks,jitterTicks},'center',builds)
 const bots=policies.map(w=>adapter(w,sim.profile.side))
 const peers=bots.map((b,i)=>receiver(b,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(a=>a.health>0)){
   frames=sim.step(peers.map((peer,i)=>peer.sample(frames[i],ticks)))
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(s=>s.health))
 const result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,condition,enemy,result,ticks,hp,timeout:hp[0]>0&&hp[1]>0,sample:bots[seat].sample?.()}
}
if(!isMainThread&&workerData?.squint)
 parentPort.on('message',q=>parentPort.postMessage(run(q,workerData.players,workerData.roster,workerData.limit)))

export async function play(players,roster,limit,jobs,callback){
 const count=Math.min(Number(process.env.S4_MAX_WORKERS||2),availableParallelism(),jobs.length)
 if(!Number.isInteger(count)||count<1)throw Error('Worker count')
 const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{squint:true,players,roster,limit}}))
 const start=performance.now(),usage={workers:count,jobs:0,ticks:0,ms:0}
 let index=0
 try{
   await Promise.all(workers.map(async w=>{
     while(index<jobs.length){
       if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
       const i=index++,q=jobs[i]
       w.postMessage(q)
       const [g]=await once(w,'message')
       usage.ticks+=g.ticks;usage.jobs++;usage.ms=Math.round(performance.now()-start)
       callback(g,i,usage)
     }
   }))
   return usage
 }finally{await Promise.all(workers.map(w=>w.terminate()))}
}
