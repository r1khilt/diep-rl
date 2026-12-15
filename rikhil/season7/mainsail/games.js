import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {build} from '../builds.js'
import {createAgent as parent} from '../../season4/agents.js'
import {createMainsail} from './index.js'
export function adapter(weights,side){
 const {mainsail,...rest}=weights
 // Preserve the Equinox planning constants while trying legal stat
 // allocations. The simulator uses weights.build for the actual tank.
 const base=parent(mainsail?.planning?{...rest,build:mainsail.planning}:rest,side)
 return mainsail?createMainsail(weights,side,base):base
}
let make
const layouts={standard:'center',arena:'arena',open:'spread',physics:'center',lag:'center'}
export function run({seed,seat,condition,enemy,actor},players,roster,limit){
 if(!Object.hasOwn(layouts,condition)||![0,1].includes(seat)||seed<1590000000||seed>=1600000000||
   !Number.isSafeInteger(seed)||!Number.isSafeInteger(limit)||limit<1||limit>1500)throw Error('Invalid Mainsail match')
 const order=a=>seat?[a[1],a[0]]:a
 const hero=players[actor]
 const policies=order([hero,roster[enemy]])
 const builds=policies.map(w=>build(w.build.tank,w.build.stats))
 const sim=(make??=duelWorker())(options(seed,condition),layouts[condition],builds)
 const bots=policies.map(w=>adapter(w,sim.profile.side))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(a=>a.health>0)){
   frames=sim.step(bots.map((b,i)=>b(frames[i])))
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(s=>s.health))
 const result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,condition,enemy,result,ticks,hp,sample:bots[seat].sample?.()}
}
if(!isMainThread&&workerData?.mainsail)
 parentPort.on('message',q=>parentPort.postMessage(run(q,workerData.players,workerData.roster,workerData.limit)))

export async function play(players,roster,limit,jobs,callback){
 const count=Math.min(Number(process.env.S4_MAX_WORKERS||1),availableParallelism(),jobs.length)
 if(!Number.isInteger(count)||count<1)throw Error('Worker count')
 const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{mainsail:true,players,roster,limit}}))
 const start=performance.now(),usage={workers:count,jobs:0,ticks:0,ms:0}
 let index=0
 try{
   await Promise.all(workers.map(async w=>{
     while(index<jobs.length){
       if(existsSync('runs/s7/STOP'))throw Error('Stopped')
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
