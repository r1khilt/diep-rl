import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {isDeepStrictEqual} from 'node:util'
import {read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {summarize,hp,opponents,make} from '../league.js'
import {profile,receiver} from '../transfer/stress.js'
import {rival} from '../bastion/roster.js'
import {createKeel} from './index.js'
export const bastion=read('season7/bastion/local.json')
export const controls={Aurora:read('models/aurora.json'),Sail:read('season7/typhoon/sail.json'),
  Maple:read('models/maple.json'),Necromancer:make(17),Penta:opponents.Penta,AutoTrapper:make(44),
  Annihilator:opponents.Annihilator,Rocketeer:opponents.Rocketeer}
const roster={...rival,...controls}
export const modes={
  standard:['standard',{}],open:['open',{}],arena:['arena',{}],queue:['standard',{inputTicks:2}],
  short:['standard',{inputTicks:1,viewTicks:1,jitterTicks:1}],
  jitter:['standard',{inputTicks:2,viewTicks:2,jitterTicks:2}],
  lag:['open',{inputTicks:1,viewTicks:1,jitterTicks:1}],
  burst:['standard',{inputTicks:2,viewTicks:1,jitterTicks:1,drop:.12,burst:3}],
  loss:['danny',{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4}],
  double:['standard',{stride:2,inputTicks:2}],stride:['standard',{stride:2}]
}
export function plan({seed,n,conditions,enemies,limit}){
  if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<1360000000||seed+n*conditions.length>1370000000||
    !Number.isInteger(limit)||limit<1||conditions.some(c=>!Object.hasOwn(modes,c))||
    enemies.some(e=>!Object.hasOwn(roster,e)))throw Error('Invalid Keel panel')
  return conditions.flatMap((condition,i)=>enemies.flatMap(enemy=>Array.from({length:2*n},(_,j)=>
    ({seed:seed+i*n+(j>>1),seat:j%2,condition,enemy,limit}))))
}
let combined
export function composite(){
  if(!combined){
    const {net}=read('season7/squint/scaled.json')
    combined={...bastion,lens:{mode:'learned',net:read('season7/lens/network.json')},squint:{mode:'learned',net}}
  }
  return combined
}
export function match(simulator,keel,job,shadow=false){
  const {seed,seat,condition,enemy,limit}=job,order=a=>seat?a.toReversed():a
  const [kind,transport]=modes[condition],layout={open:'spread',danny:'spread',arena:'arena'}[kind]??'center'
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  const settings={...options(seed,kind),inputTicks,viewTicks,jitterTicks}
  const foe=roster[enemy],sim=simulator(settings,layout,order([bastion.build,foe.build]))
  const parent=shadow==='combined'||shadow==='agreement'?composite():bastion
  const raw=createAgent(parent,settings.side)
  const player=keel?createKeel({build:bastion.build,keel},settings.side,raw):raw
  let calls=0,changed=0
  const control=shadow==='agreement'?createKeel({build:bastion.build,keel},settings.side,createAgent(bastion,settings.side)):
    shadow&&createAgent(parent,settings.side)
  const actor=shadow?f=>{
    calls++
    const a=control(f)
    if(!isDeepStrictEqual(a,player(f)))changed++
    return a
  }:player
  const peers=order([actor,createAgent(foe,settings.side)]).map((p,i)=>receiver(p,seed,i,transport))
  let frames=sim.observe(),ticks=0,state=sim.audit()
  while(ticks<limit&&state.every(q=>q.health>0)){
    frames=sim.step(peers.map((p,i)=>p.sample(frames[i],ticks)))
    ticks++
    state=sim.audit()
  }
  if(shadow)return [ticks,calls,changed]
  const health=order(state.map(q=>q.health)),result=Number(health[0]>0)-Number(health[1]>0)
  return [result,ticks,+health.every(x=>x>0),Math.round(1000*(health[0]/hp(bastion)-health[1]/hp(foe)))]
}
if(!isMainThread&&workerData?.keelDuel){
  const simulator=duelWorker()
  parentPort.on('message',({keel,job,shadow})=>parentPort.postMessage(match(simulator,keel,job,shadow)))
}
export async function pool(run){
  const workers=Math.min(3,Number(process.env.S4_MAX_WORKERS||3),Number(process.env.S4_WORKERS||3))
  if(!Number.isInteger(workers)||workers<1)throw Error('Invalid worker count')
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{keelDuel:true}}))
  async function play(keel,jobs,shadow=false){
    let k=0
    const rows=[]
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage({job:jobs[i],keel,shadow})
        const [r]=await once(w,'message')
        rows[i]=r
      }
    }))
    return rows
  }
  try{return await run(play)}
  finally{await Promise.all(farm.map(w=>w.terminate()))}
}
export function unpack(jobs,records){
  if(jobs.length!==records.length)throw Error('Incomplete panel')
  return records.map(([result,ticks,end,margin],i)=>{
    if(![-1,0,1].includes(result)||!Number.isInteger(ticks)||ticks<1||ticks>jobs[i].limit||
       !(end===0||end===1&&!result&&ticks===jobs[i].limit)||!Number.isInteger(margin)||Math.abs(margin)>1000)
      throw Error('Invalid record')
    return {...jobs[i],result,ticks,timeout:!!end,margin:margin/1000}
  })
}
export function stats(rows){
  const q=summarize(rows),margin=rows.reduce((s,r)=>s+r.margin,0)/rows.length
  return {...q,margin,value:q.points+.12*margin}
}
export async function screen(settings,configs){
  const jobs=plan(settings),results={}
  await pool(async play=>{
    for(const [name,q] of Object.entries(configs)){
      const records=await play(q,jobs),games=unpack(jobs,records),summary=stats(games)
      results[name]={summary,records}
      console.error(name,summary.w,summary.l,summary.d,summary.value.toFixed(3),
        settings.conditions.map(c=>stats(games.filter(g=>g.condition===c)).points.toFixed(2)))
    }
  })
  return {settings,configs,results}
}
