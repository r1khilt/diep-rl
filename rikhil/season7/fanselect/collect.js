// Whole-prefix replay: use the simulator only outside the actor. A paired
// measurement is accepted only when the cameras, commands and health at
// the fork match the original. The actor gets no reward or state labels.
import {createHash} from 'node:crypto'
import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {rng} from '../../sim/engine.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {createFanSelect,names} from './index.js'
import {actor,rivals,allowed} from './arena.js'

const player=actor()
const duration=48
function sample(make,job){
  const {seed,seat,enemy,earliest,context}=job,opponent=rivals[enemy]
  const order=a=>seat?a.toReversed():a
  let jobs=0,total=0,baseline
  const branches=[]
  for(let i=0;i<names.length;i++){
    const sim=make(options(seed),'center',order([player.build,opponent.build]))
    let at,vec
    const policy=createFanSelect(player,3000,(x,t)=>{
      if(at!==undefined)return 0
      if(t<earliest)return context
      at=t;vec=x
      return i
    })
    const actors=order([policy,createAgent(opponent,3000)])
    let f=sim.observe(),t=0,hp=order(sim.audit()).map(p=>p.health)
    const hash=createHash('sha256')
    jobs++
    while(t<(at===undefined?earliest+120:at+duration)&&hp.every(v=>v>0)){
      if(at===undefined)hash.update(JSON.stringify(f))
      const commands=actors.map((p,j)=>p(f[j]))
      if(at===undefined)hash.update(JSON.stringify(commands))
      else if(t===at){
        hash.update(JSON.stringify(commands[1-seat]))
        const check={at,vec,hp,prefix:hash.digest('hex')}
        if(i===0)baseline=check
        else assert.deepEqual(check,baseline)
      }
      f=sim.step(commands)
      hp=order(sim.audit()).map(p=>p.health)
      t++
    }
    total+=t
    if(at===undefined){
      assert.equal(i,0)
      return {...job,jobs,ticks:total}
    }
    const dSelf=baseline.hp[0]-hp[0],dEnemy=baseline.hp[1]-hp[1]
    const result=Number(hp[0]>0)-Number(hp[1]>0)
    const value=Math.max(-3,Math.min(3,(dEnemy-dSelf)/20))+result
    branches.push([+value.toFixed(6),result,t-at,+dSelf.toFixed(3),+dEnemy.toFixed(3)])
  }
  return {...job,jobs,ticks:total,at:baseline.at,x:baseline.vec,branches}
}
if(!isMainThread){
  const make=duelWorker()
  parentPort.on('message',job=>parentPort.postMessage(sample(make,job)))
}
export function schedule(seed=1210100000,n=224){
  allowed(seed,n)
  const draw=rng(seed)
  return Array.from({length:n},(_,i)=>({
    seed:seed+i,seat:i%2,enemy:i%3===2?'Cover':'Squall',
    earliest:16+16*Math.floor(draw()*7),context:draw()<.5?0:Math.floor(draw()*names.length)
  }))
}
if(isMainThread&&import.meta.main){
  const seed=Number(process.argv[2]??1210100000),n=Number(process.argv[3]??224)
  const jobs=schedule(seed,n),rows=[]
  const workers=Math.min(3,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3)
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  let k=0
  const t0=performance.now(),usage={jobs:0,ticks:0,workers}
  try{
    await Promise.all(farm.map(async w=>{
      while(k<n){
        const i=k++
        w.postMessage(jobs[i])
        const [r]=await once(w,'message')
        rows[i]=r
        usage.jobs+=r.jobs;usage.ticks+=r.ticks
        if(i%40===39)console.error(i+1,usage.jobs,usage.ticks)
      }
    }))
  }finally{await Promise.all(farm.map(w=>w.terminate()))}
  usage.ms=performance.now()-t0
  console.log(JSON.stringify({seed,n,duration,usage,rows}))
}
