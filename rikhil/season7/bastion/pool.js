import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {aurora,rival,check} from './roster.js'
import {createBastion} from './index.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {summarize,hp} from '../league.js'
import {profile,receiver} from '../transfer/stress.js'
export const modes={
 standard:['standard',{}],arena:['arena',{}],open:['open',{}],
 double:['standard',{stride:2,inputTicks:2}],far:['open',{stride:2,inputTicks:2}],close:['arena',{stride:2,inputTicks:2}],
 stride:['standard',{stride:2}],lag:['open',{inputTicks:1,viewTicks:1,jitterTicks:1}],
 burst:['standard',{inputTicks:2,viewTicks:1,jitterTicks:1,drop:.12,burst:3}],queue:['standard',{inputTicks:2}]
}
export function plan(seed,n,conditions,enemies,limit=1500){
  check(seed,n*conditions.length)
  if(!Number.isInteger(limit)||limit<1||conditions.some(c=>!Object.hasOwn(modes,c))||
    enemies.some(e=>!Object.hasOwn(rival,e)))throw Error('Invalid Bastion panel')
  return conditions.flatMap((condition,i)=>enemies.flatMap(enemy=>Array.from({length:2*n},(_,j)=>
    ({seed:seed+i*n+(j>>1),seat:j%2,condition,enemy,limit}))))
}
export function match(make,params,job){
  const {seed,seat,condition,enemy,limit}=job,order=a=>seat?a.toReversed():a
  const [kind,transport]=modes[condition],layout={open:'spread',arena:'arena'}[kind]??'center'
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  const settings={...options(seed,kind),inputTicks,viewTicks,jitterTicks}
  const opponent=rival[enemy],sim=make(settings,layout,order([aurora.build,opponent.build]))
  const raw=createAgent(aurora,settings.side)
  const player=params?createBastion({build:aurora.build,bastion:params},settings.side,raw):raw
  const peers=order([player,createAgent(opponent,settings.side)]).map((p,i)=>receiver(p,seed,i,transport))
  let f=sim.observe(),ticks=0,state=sim.audit(),early=0,paid=0,visible=0
  while(ticks<limit&&state.every(q=>q.health>0)){
    if(f[seat]?.entities.some(q=>q.sides===4&&q.radius===31&&q.color===15))visible++
    f=sim.step(peers.map((p,i)=>p.sample(f[i],ticks)))
    ticks++
    state=sim.audit()
    if(ticks<=80){
      early=1-state[1-seat].health/hp(opponent)
      paid=1-state[seat].health/hp(aurora)
    }
  }
  const health=order(state.map(q=>q.health)),result=Number(health[0]>0)-Number(health[1]>0)
  return {...job,ticks,result,timeout:health.every(q=>q>0),early:+early.toFixed(5),paid:+paid.toFixed(5),visible,hp:health}
}
if(!isMainThread&&workerData?.bastionDuel){
  const make=duelWorker()
  parentPort.on('message',({params,job})=>parentPort.postMessage(match(make,params,job)))
}
export async function pool(run,capacity=3){
  const workers=Math.max(1,Math.min(capacity,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3))
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{bastionDuel:true}}))
  const usage={workers,jobs:0,ticks:0},start=performance.now()
  async function play(params,jobs){
    let k=0
    const rows=[]
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage({job:jobs[i],params})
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
  return {...q,early:mean(r=>r.early),paid:mean(r=>r.paid),visible:mean(r=>r.visible/r.ticks),
    margin:mean(r=>r.hp[0]/hp(aurora)-r.hp[1]/hp(rival[r.enemy])),fast:rows.filter(r=>r.result>0&&r.ticks<=125).length}
}
export const compact=rows=>rows.map(r=>[r.result,r.ticks,...r.hp,r.early,r.paid,r.visible])
export function log(id,q){
  console.error(id,q.w,q.l,q.d,'fast',q.fast,'early',q.early.toFixed(2),'paid',q.paid.toFixed(2),'visible',q.visible.toFixed(2))
}
