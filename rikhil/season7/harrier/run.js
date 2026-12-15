import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {read} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {receiver} from '../transfer/stress.js'
import {rival} from '../bastion/roster.js'
import {createHarrier} from './index.js'
export const Bastion=read('season7/bastion/local.json')
export const Polar={...Bastion,squint:{mode:'learned',net:read('season7/squint/scaled.json').net},
  lens:{mode:'learned',net:read('season7/lens/network.json')}}
const arm=(range,risk,screen,trust,focus=null)=>({range,risk,screen,trust,focus})
export const initial={Polar:null,Charge:arm(40,.4,0,.3),Split:arm(90,2,1,.5),
  Shadow:arm(240,3,0,.7),Crash:arm(45,-1,0,.25,1.6),Slip:arm(115,.4,2,.7,0),
  Steer:arm(100,1,.25,2),Break:arm(110,1,0,.5,1)}
let make
export function play({seed,seat,enemy,rate,policy,name}){
  const foe=rival[enemy],player=name==='Bastion'?Bastion:Polar
  const order=a=>seat?a.toReversed():a
  const stride=rate==='slow'?2:1,inputTicks=stride===2?2:0
  const opt={...options(seed,'open'),inputTicks,viewTicks:0,jitterTicks:0}
  const sim=(make??=duelWorker())(opt,'spread',order([player.build,foe.build]))
  const base=createAgent(player,opt.side)
  const bot=policy?createHarrier({harrier:policy.fast!==undefined?policy:{[rate]:policy}},opt.side,base):base
  const peers=order([bot,createAgent(foe,opt.side)]).map((b,i)=>receiver(b,seed,i,{stride,inputTicks}))
  let f=sim.observe(),state=sim.audit(),ticks=0
  while(ticks<1500&&state.every(a=>a.health>0)){
    f=sim.step(peers.map((p,i)=>p.sample(f[i],ticks)))
    state=sim.audit()
    ticks++
  }
  const [a,b]=order(state.map(q=>q.health))
  return [Number(a>0)-Number(b>0),ticks]
}
export function plan({seed,n,enemies,arms}){
  if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<1430000000||seed+n>1440000000)throw RangeError('seeds')
  const jobs=[]
  for(let i=0;i<n;i++)for(const enemy of enemies)for(const rate of ['fast','slow'])
    for(const seat of [0,1])for(const [name,policy] of Object.entries(arms[rate]))
      jobs.push({seed:seed+i,seat,rate,enemy,name,policy})
  return jobs
}
if(!isMainThread)parentPort.on('message',j=>parentPort.postMessage(play(j)))
export async function run(spec){
  const jobs=plan(spec),records=[],farm=Array.from({length:3},()=>new Worker(new URL(import.meta.url)))
  let k=0
  try{
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage(jobs[i])
        ;[records[i]]=await once(w,'message')
      }
    }))
  }finally{await Promise.all(farm.map(w=>w.terminate()))}
  return {spec,records}
}
if(isMainThread&&import.meta.main){
  const data=await run({seed:1430010000,n:12,enemies:['Quay','Pincer','Scaled'],arms:{fast:initial,slow:initial}})
  console.log(JSON.stringify(data))
}
