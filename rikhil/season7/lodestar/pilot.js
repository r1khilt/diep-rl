import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {createDrift} from '../drift/index.js'
import {createSquint} from '../squint/index.js'
import {createGuardedLens} from '../lens/guard.js'
import {createBastion} from '../bastion/index.js'
import {createFacets} from '../facets/index.js'
import {createMeridian} from '../meridian/index.js'
import {createLodestar} from './index.js'
import {recipe} from './recipe.js'
import {save} from '../../season6/common.js'
import {digest} from '../matched.js'

// Local adapter until the shared registry handles Lodestar.
export function compose(w,side){
  const {facets,glint,bastion,lens,squint,drift,lodestar,meridian,...base}=w
  const inner=lodestar?createLodestar:createMeridian
  let a=inner(w,side,createAgent(base,side))
  for(const wrap of [createDrift,createSquint,createGuardedLens,createBastion,createFacets])a=wrap(w,side,a)
  return a
}
export function schedule({conditions,bench,n,seed}){
  const jobs=[]
  for(const condition of conditions)for(const enemy in bench)for(let i=0;i<n;i++,seed++)
    for(const seat of [0,1])jobs.push({condition,enemy,seed,seat})
  return jobs
}
let make
export function play({players,bench,limit},{condition,enemy,seed,seat},id){
  const {condition:c,transport}=modes[condition]
  const layout=({open:'spread',arena:'arena'})[c]??'center'
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  const p=players[id],r=bench[enemy],order=xs=>seat?xs.reverse():xs
  const sim=(make??=duelWorker())({...options(seed,c),inputTicks,viewTicks,jitterTicks},layout,order([p.build,r.build]))
  const side=sim.profile.side
  const actor=p.lodestar?compose(p,side):createAgent(p,side)
  let ms=0,calls=0
  function timed(f){
    const start=performance.now(),action=actor(f)
    ms+=performance.now()-start
    calls++
    return action
  }
  const bots=order([timed,createAgent(r,side)])
  const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
  let f=sim.observe(),ticks=0,hp=sim.audit()
  while(ticks<limit&&hp.every(s=>s.health>0)){
    f=sim.step(bots.map((b,i)=>peers?peers[i].sample(f[i],ticks):b(f[i])))
    hp=sim.audit()
    ticks++
  }
  const [a,b]=order(hp.map(s=>s.health))
  return [Number(a>0)-Number(b>0),ticks,Math.round(ms*1000),calls]
}
if(!isMainThread&&workerData?.lodestar!==undefined){
  const spec=recipe(),jobs=schedule(spec)
  for(let i=workerData.lodestar;i<jobs.length;i+=3){
    for(const id in spec.players)parentPort.postMessage({i,id,row:play(spec,jobs[i],id)})
  }
}else if(import.meta.main){
  const spec=recipe(),start=performance.now()
  const records=Object.fromEntries(Object.keys(spec.players).map(k=>[k,[]]))
  await Promise.all([0,1,2].map(lodestar=>new Promise((resolve,reject)=>{
    new Worker(new URL(import.meta.url),{workerData:{lodestar}}).on('message',({i,id,row})=>records[id][i]=row)
      .on('error',reject).on('exit',code=>code?reject(Error(String(code))):resolve())
  })))
  const all=Object.values(records).flat()
  const usage={jobs:all.length,ticks:all.reduce((s,r)=>s+r[1],0),ms:Math.round(performance.now()-start)}
  save('season7/lodestar/pilot.json',{hash:digest(spec),records,usage})
  console.log(usage)
}
