// Use the actual production dispatcher twice on exactly the same camera
// stream. Run baseline commands in the duel. Check every command field.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {isDeepStrictEqual} from 'node:util'
import {read} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {profile,receiver} from '../transfer/stress.js'
import {opponents,make} from '../league.js'
import {aurora,rival,check} from './roster.js'
import {modes} from './pool.js'
export const controls={Aurora:aurora,Northstar:read('models/northstar.json'),Sail:read('season7/typhoon/sail.json'),
 Maple:read('models/maple.json'),Necromancer:make(17),Penta:opponents.Penta,AutoTrapper:make(44),
 Annihilator:opponents.Annihilator,Rocketeer:opponents.Rocketeer}
export const positive={Quay:rival.Quay,Scaled:rival.Scaled}
const candidate=read('season7/bastion/local.json')
export const settings={seed:1300600000,n:2,conditions:['double','stride','far','burst'],limit:750}
export function schedule({seed,n,conditions,limit}){
  check(seed,n*(conditions.length+1))
  return [...conditions,'standard'].flatMap((condition,i)=>{
    const names=condition==='standard'?Object.keys(positive):[...Object.keys(controls),...Object.keys(positive)]
    return names.flatMap(enemy=>Array.from({length:2*n},(_,j)=>({enemy,condition,seed:seed+n*i+(j>>1),seat:j%2,limit})))
  })
}
function shadow(make,{enemy,condition,seed,seat,limit}){
  const [kind,transport]=modes[condition],layout=kind==='open'?'spread':'center'
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  const opts={...options(seed,kind),inputTicks,viewTicks,jitterTicks}
  const order=a=>seat?a.toReversed():a
  const foe=controls[enemy]??positive[enemy]
  const sim=make(opts,layout,order([aurora.build,foe.build]))
  const base=createAgent(aurora,opts.side),test=createAgent(candidate,opts.side)
  let frames=0,changed=0,first=-1
  const actor=f=>{
    const ordinary=base(f),proposed=test(f)
    frames++
    if(!isDeepStrictEqual(ordinary,proposed)){
      changed++
      if(first===-1)first=f.tick
    }
    return ordinary
  }
  const peers=order([actor,createAgent(foe,opts.side)]).map((q,i)=>receiver(q,seed,i,transport))
  let f=sim.observe(),t=0
  while(t<limit&&sim.audit().every(r=>r.health>0)){
    f=sim.step(peers.map((q,i)=>q.sample(f[i],t)))
    t++
  }
  return [t,frames,changed,first]
}
if(!isMainThread&&workerData?.bastionShadow){
  const make=duelWorker()
  parentPort.on('message',job=>parentPort.postMessage(shadow(make,job)))
}
export function summarize(jobs,records){
  if(jobs.length!==records.length)throw Error('Incomplete controls')
  const result={}
  for(const [i,[ticks,frames,changed,first]] of records.entries()){
    const {enemy,condition,limit}=jobs[i]
    if(frames<1||frames>ticks||ticks>limit||changed<0||changed>frames||(first===-1)!==(changed===0))
      throw Error('Invalid counts')
    const group=positive[enemy]?(condition==='standard'?'FullFactory':'ActiveFactory'):'Negative'
    const row=result[group]??={games:0,ticks:0,frames:0,changed:0,different:0}
    row.games++;row.ticks+=ticks;row.frames+=frames;row.changed+=changed
    if(changed)row.different++
  }
  return result
}
if(isMainThread&&import.meta.main){
  const jobs=schedule(settings),records=[]
  const count=Math.max(1,Math.min(3,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3))
  const farm=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{bastionShadow:true}}))
  let k=0
  try{
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage(jobs[i])
        const [r]=await once(w,'message')
        records[i]=r
      }
    }))
  }finally{await Promise.all(farm.map(w=>w.terminate()))}
  const summary=summarize(jobs,records)
  console.error(summary)
  console.log(JSON.stringify({settings,summary,records}))
}
