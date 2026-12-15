import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {bench,allowed} from './roster.js'
import {createCorral} from './index.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {summarize,hp} from '../league.js'
import {profile,receiver} from '../transfer/stress.js'
export const modes={standard:['standard',{}],open:['open',{}],slow:['open',{stride:2,inputTicks:2}],
  lag:['open',{inputTicks:1,viewTicks:1,jitterTicks:1}],late:['open',{inputTicks:5,viewTicks:1,stride:2}],
  queued:['open',{inputTicks:2}],third:['open',{inputTicks:3,stride:2}],fourth:['open',{inputTicks:4,stride:2}],
  delayed:['standard',{inputTicks:2,stride:2}]}
export function panel(seed,n,conditions,opponents=['Northstar'],limit=1500){
  allowed(seed,n*conditions.length)
  if(!Number.isInteger(limit)||limit<1||conditions.some(c=>!Object.hasOwn(modes,c))||
    opponents.some(e=>!Object.hasOwn(bench,e)))throw Error('Invalid Corral panel')
  return conditions.flatMap((condition,i)=>opponents.flatMap(enemy=>Array.from({length:2*n},(_,j)=>
    ({seed:seed+i*n+(j>>1),seat:j%2,condition,enemy,limit}))))
}
export function match(make,player,job){
  const {seed,seat,condition,enemy,limit}=job,order=a=>seat?a.toReversed():a
  const [kind,transport]=modes[condition],layout=kind==='open'?'spread':'center'
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  const params={...options(seed,kind),inputTicks,viewTicks,jitterTicks}
  const rival=bench[enemy],sim=make(params,layout,order([player.build,rival.build]))
  let attacks=0
  const actor=player.corral?createCorral(player,params.side,()=>attacks++):createAgent(player,params.side)
  const peers=order([actor,createAgent(rival,params.side)]).map((p,i)=>receiver(p,seed,i,transport))
  const finish=sim.watchDamage()
  let f=sim.observe(),ticks=0,state=sim.audit(),peak=0,near=0,pressure=0
  while(ticks<limit&&state.every(q=>q.health>0)){
    const obs=f[1-seat]
    if(obs){
      let swarm=0,engaged=0
      for(const o of obs.entities){
        if(o.self||o.color!==15||o.sides!==3||o.radius!==14)continue
        if(o.x*o.x+o.y*o.y<250**2)swarm++
        if(o.x*o.x+o.y*o.y<105**2)engaged++
      }
      peak=Math.max(peak,swarm);near=Math.max(near,engaged)
      if(swarm>=4)pressure++
    }
    f=sim.step(peers.map((p,i)=>p.sample(f[i],ticks)))
    ticks++
    state=sim.audit()
  }
  const health=order(state.map(q=>q.health)),result=Number(health[0]>0)-Number(health[1]>0)
  const dmg=order(finish()).map(q=>+q.enemy.toFixed(3))
  const margin=health[0]/hp(player)-health[1]/hp(rival)
  return {...job,ticks,result,timeout:health.every(q=>q>0),margin:+margin.toFixed(5),
    taken:dmg[0],dealt:dmg[1],peak,near,pressure,attacks}
}
if(!isMainThread){
  const make=duelWorker()
  parentPort.on('message',({player,job})=>parentPort.postMessage(match(make,player,job)))
}
export async function pool(run,capacity=3){
  const workers=Math.max(1,Math.min(capacity,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3))
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  const usage={workers,jobs:0,ticks:0},start=performance.now()
  async function play(player,jobs){
    let k=0
    const rows=[]
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage({job:jobs[i],player})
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
export function stats(rows){
  const q=summarize(rows)
  const mean=fn=>rows.reduce((s,r)=>s+fn(r),0)/rows.length
  return {...q,hit:rows.filter(r=>r.dealt>0).length,dealt:mean(r=>r.dealt),taken:mean(r=>r.taken),
    margin:mean(r=>r.margin),peak:mean(r=>r.peak),near:mean(r=>r.near),pressure:mean(r=>r.pressure),attacks:mean(r=>r.attacks)}
}
export const compact=rows=>rows.map(r=>[r.result,r.ticks,+r.timeout,r.dealt,r.taken,r.margin,r.peak,r.near,r.pressure,r.attacks])
export function log(id,q){
  console.error(id,q.w,q.l,q.d,'hit',q.hit,'damage',q.dealt.toFixed(1),'near',q.near.toFixed(1),'peak',q.peak.toFixed(1),'waves',q.attacks.toFixed(1))
}
