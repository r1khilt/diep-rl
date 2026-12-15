import {createSonar} from './index.js'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {file} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {profiles} from '../squint/games.js'
import {build} from '../builds.js'
import {createGlint} from '../glint/index.js'
import {createFacets} from '../facets/index.js'

export const layouts={standard:'center',arena:'arena',open:'spread',physics:'center',lag:'center',arrival:'arrival',burst:'center',half:'center',loss:'center',jitter:'center',sparse:'center',uneven:'center'}
export function adapter(weights,side){
 const {sonar,facets,glint,...rest}=weights
 const base=createAgent(rest,side)
 if(sonar)return createSonar(weights,side,base)
 if(facets)return createFacets(weights,side,base)
 return glint?createGlint(weights,side,base):base

}

let make
export function run({seed,seat,condition,enemy,actor},players,roster,limit){
 if(!Object.hasOwn(layouts,condition)||![0,1].includes(seat)||seed<1420000000||seed>=1430000000||
   !Number.isSafeInteger(seed)||!Number.isSafeInteger(limit)||limit<1||limit>1500)throw Error('Invalid Sonar match')
 const order=a=>seat?[a[1],a[0]]:a
 const policies=order([players[actor],roster[enemy]])
 const builds=policies.map(w=>build(w.build.tank,w.build.stats))
 const transport=profiles[condition]
 const {inputTicks,viewTicks,jitterTicks}=profile(transport)
 const settings=transport?{...options(seed),inputTicks,viewTicks,jitterTicks}:options(seed,condition)
 const sim=(make??=duelWorker())(settings,layouts[condition],builds)
 const bots=policies.map(w=>adapter(w,sim.profile.side))
 const held=[null,null],peers=transport&&bots.map((q,i)=>receiver(q,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(a=>a.health>0)){
   if(peers)for(let i=0;i<2;i++)held[i]=peers[i].sample(frames[i],ticks)
   else for(let i=0;i<2;i++)if(condition!=='arrival'||ticks%2===0||!held[i])held[i]=bots[i](frames[i])
   frames=sim.step(held)
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(s=>s.health))
 const result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,condition,enemy,result,ticks,hp,timeout:hp[0]>0&&hp[1]>0,sample:bots[seat].sample?.()}
}
if(!isMainThread&&workerData?.sonar)
 parentPort.on('message',q=>parentPort.postMessage(run(q,workerData.players,workerData.roster,workerData.limit)))

export async function play(players,roster,limit,jobs,callback){
 const count=Math.min(process.env.S4_DEDICATED==="1"?14:3,Number(process.env.S4_MAX_WORKERS||3),availableParallelism(),jobs.length)
 if(!Number.isInteger(count)||count<1)throw Error('Worker count')
 const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{sonar:true,players,roster,limit}}))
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
