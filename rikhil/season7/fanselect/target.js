// Offline supervised estimate of the lateral residual at nominal intercept.
// The evaluator joins future positions only after the match is finished.
import {isMainThread,Worker,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {z} from '../builds.js'
import {createFanSelect} from './index.js'
import {fixed,rivals,allowed} from './arena.js'

export function label({t,d,g,angle},path){
  const origin=path[t+2]?.[0]
  if(!origin)return
  for(let j=0;j<=64;j++){
    const next=path[t+2+j]?.[1]
    if(!next)return
    const x=(next.x-origin.x)*z,y=(next.y-origin.y)*z
    const travel=77-g*10+41*z*j+117*(1-.9**j)
    if(travel>=Math.hypot(x,y)){
      const a=Math.atan2(y,x)-angle
      return Math.max(-150,Math.min(150,d*Math.atan2(Math.sin(a),Math.cos(a))))
    }
  }
}

function collect(make,job){
  const {seed,seat,limit}=job,opponent=rivals.Squall
  const order=a=>seat?a.toReversed():a
  const sim=make(options(seed),'center',order([fixed.alternate.build,opponent.build]))
  const path=[],trace=[],samples=[]
  const player=createFanSelect(fixed.alternate,3000,undefined,p=>trace.push(p))
  const actors=order([player,createAgent(opponent,3000)])
  let f=sim.observe(),state=sim.audit()
  while(path.length<limit&&state.every(v=>v.health>0)){
    path.push(order(state))
    f=sim.step(actors.map((p,i)=>p(f[i])))
    state=sim.audit()
  }
  for(const p of trace){
    const y=label(p,path)
    if(Number.isFinite(y))samples.push({t:p.t,x:p.x,y})
  }
  return {...job,ticks:path.length,captured:trace.length,samples}
}
if(!isMainThread){
  const make=duelWorker()
  parentPort.on('message',job=>parentPort.postMessage(collect(make,job)))
}
if(isMainThread&&import.meta.main){
  const seed=1210500000,n=48,limit=1500,rows=[]
  allowed(seed,n)
  const workers=Math.min(3,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3)
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  let k=0
  const t0=performance.now(),usage={jobs:0,ticks:0,workers,samples:0,captured:0}
  try{
    await Promise.all(farm.map(async w=>{
      while(k<2*n){
        const i=k++
        w.postMessage({seed:seed+(i>>1),seat:i%2,limit})
        const [r]=await once(w,'message')
        rows[i]=r
        usage.jobs++;usage.ticks+=r.ticks;usage.samples+=r.samples.length;usage.captured+=r.captured
        if(i%16===15)console.error(i+1,usage.ticks,usage.samples)
      }
    }))
  }finally{await Promise.all(farm.map(w=>w.terminate()))}
  usage.ms=performance.now()-t0
  console.log(JSON.stringify({seed,n,limit,usage,rows}))
}
