import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {read} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {stress} from '../transfer/stress.js'
import {rival} from '../bastion/roster.js'
import {vision} from './vision.js'
export const bastion=read('season7/bastion/local.json')
export const aurora=read('models/aurora.json')
export const transport={inputTicks:2,stride:2}
export const spec={seed:1390010000,n:96,conditions:['danny','open'],enemies:['Quay','Pincer'],limit:1500}
export function plan({seed,n,conditions,enemies,limit}){
  if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<1390000000||seed+n>1400000000||
     !Number.isInteger(limit)||limit<1||conditions.some(c=>!['danny','open'].includes(c))||
     enemies.some(k=>!Object.hasOwn(rival,k)))throw Error('Invalid Bulwark panel')
  return conditions.flatMap(condition=>enemies.flatMap(enemy=>Array.from({length:2*n},(_,j)=>
    ({condition,enemy,seed:seed+(j>>1),seat:j%2,limit}))))
}
let observer
function start({seed,seat,condition,enemy}){
  const builds=[bastion.build,rival[enemy].build]
  const settings={...options(seed,condition),inputTicks:2,viewTicks:0,jitterTicks:0}
  const sim=(observer??=duelWorker())(settings,'spread',seat?builds.toReversed():builds)
  return vision(sim.observe()[seat])
}
export function play(job){
  const {seed,seat,condition,enemy,limit}=job
  const rows=[aurora,bastion].map(player=>{
    const r=stress({seed,seat,condition,policies:[player,rival[enemy]],limit,transport})
    return [r.result,r.ticks,+r.timeout,...r.hp.map(h=>Math.round(h*1000))]
  })
  return [start(job),...rows]
}
if(!isMainThread&&workerData?.bulwark)
  parentPort.on('message',job=>parentPort.postMessage(play(job)))
export async function pool(jobs){
  const workers=Math.min(3,Number(process.env.S4_MAX_WORKERS||3),Number(process.env.S4_WORKERS||3))
  if(!Number.isInteger(workers)||workers<1)throw Error('Invalid worker count')
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{bulwark:true}}))
  let k=0,done=0,ticks=0
  const records=[]
  try{
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length){
        const i=k++
        w.postMessage(jobs[i])
        const [row]=await once(w,'message')
        records[i]=row
        ticks+=row[1][1]+row[2][1]
        if(++done%128===0)console.error(done*2,ticks)
      }
    }))
  }finally{await Promise.all(farm.map(w=>w.terminate()))}
  return records
}
if(isMainThread&&import.meta.main)
  console.log(JSON.stringify({settings:spec,records:await pool(plan(spec))}))
