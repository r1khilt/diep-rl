import {isMainThread,Worker,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {summarize,hp} from '../league.js'
import {createPincer} from './index.js'
import {pilots,opponents,allowed} from './roster.js'
export const policy=params=>({...pilots.Quay,pincer:params})
function match(make,{seed,seat,enemy,player,limit,condition}){
  const rival=opponents[enemy],order=a=>seat?a.toReversed():a
  const sim=make(options(seed,condition),condition==='arena'?'arena':'center',order([player.build,rival.build]))
  let features
  const actor=player.pincer?createPincer(player,3000,x=>features=x):createAgent(player,3000)
  const bots=order([actor,createAgent(rival,3000)])
  let ticks=0,f=sim.observe(),state=sim.audit()
  const trace={band:0,active:0}
  while(ticks<limit&&state.every(q=>q.health>0)){
    const us=f[seat].entities.some(o=>o.color===15&&o.sides===1&&o.radius===31)
    const them=f[1-seat].entities.some(o=>o.color===15&&o.sides===4&&o.radius===31)
    if(us)trace.active++
    if(us&&!them)trace.band++
    f=sim.step(bots.map((p,i)=>p(f[i])))
    state=sim.audit()
    ticks++
  }
  const health=order(state.map(q=>q.health))
  const result=Number(health[0]>0)-Number(health[1]>0)
  return {seed,seat,enemy,condition,ticks,result,timeout:health.every(v=>v>0),hp:health,...trace,features}
}
if(!isMainThread){
  const make=duelWorker()
  parentPort.on('message',job=>parentPort.postMessage(match(make,job)))
}
export function pairs(seed,n,enemy='Tidal',condition='standard',limit=1500){
  allowed(seed,n)
  return Array.from({length:2*n},(_,i)=>({seed:seed+(i>>1),seat:i%2,enemy,condition,limit}))
}
export const summary=rows=>{
  const stats=summarize(rows)
  const sum=key=>rows.reduce((s,r)=>s+r[key],0)
  const band=sum('band')/stats.ticks,active=sum('active')/stats.ticks
  const margin=rows.reduce((s,r)=>s+r.hp[0]/138-r.hp[1]/hp(opponents[r.enemy]),0)/rows.length
  return {...stats,band,active,margin,records:rows.map(r=>[r.result,r.ticks,...r.hp,r.band,r.active])}
}
export async function pool(run){
  const workers=Math.max(1,Math.min(3,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3))
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  const start=performance.now(),usage={workers,jobs:0,ticks:0}
  async function play(player,jobs){
    let k=0
    const rows=[]
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage({...jobs[i],player})
        const [r]=await once(w,'message')
        rows[i]=r
        usage.jobs++;usage.ticks+=r.ticks
      }
    }))
    usage.ms=performance.now()-start
    return rows
  }
  try{await run(play,usage)}
  finally{await Promise.all(farm.map(w=>w.terminate()))}
}
