import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {build} from '../builds.js'
import {createAgent as parent} from '../../season4/agents.js'
import {createHelix} from './index.js'
export function adapter(weights,side){
 const {helix,...rest}=weights
 const base=parent(rest,side)
 return helix?createHelix(weights,side,base):base
}
let make
const layouts={standard:'center',arena:'arena',open:'spread',physics:'center',lag:'center'}
export function run({seed,seat,condition,enemy,actor,start},players,roster,limit){
 if(!Object.hasOwn(layouts,condition)||![0,1].includes(seat)||seed<1500000000||seed>=1510000000||
   !Number.isSafeInteger(seed)||!Number.isSafeInteger(limit)||limit<1||limit>1500)throw Error('Invalid Helix match')
 const order=a=>seat?[a[1],a[0]]:a
 const p=players[actor],hero=start===undefined?p:{...p,helix:{...p.helix,start}}
 const policies=order([hero,roster[enemy]])
 const builds=policies.map(w=>build(w.build.tank,w.build.stats))
 const sim=(make??=duelWorker())(options(seed,condition),layouts[condition],builds)
 const bots=policies.map(w=>adapter(w,sim.profile.side))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 const marks=[]
 const balance=()=>state[seat].health-state[1-seat].health
 while(ticks<limit&&state.every(a=>a.health>0)){
   frames=sim.step(bots.map((b,i)=>b(frames[i])))
   state=sim.audit()
   ticks++
   if(start!==undefined&&(ticks===start||ticks===start+32||ticks===start+64))marks.push(balance())
 }
 const hp=order(state.map(s=>s.health))
 const result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,condition,enemy,result,ticks,hp,marks,sample:bots[seat].sample?.()}
}
if(!isMainThread&&workerData?.helix)
 parentPort.on('message',q=>parentPort.postMessage(run(q,workerData.players,workerData.roster,workerData.limit)))

export async function play(players,roster,limit,jobs,callback){
 const count=Math.min(Number(process.env.S4_MAX_WORKERS||1),availableParallelism(),jobs.length)
 if(!Number.isInteger(count)||count<1)throw Error('Worker count')
 const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{helix:true,players,roster,limit}}))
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
