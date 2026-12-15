import {isMainThread,parentPort,Worker} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {read} from '../../season6/common.js'
import {stress} from '../transfer/stress.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
const model=name=>read('models/'+name+'.json')
export const Tidal=model('tidal')
export const training={Maple:model('maple'),Orbit:model('orbit')}
export const profiles={...read('season7/transfer/stress-panel.json').profiles,
  short:{inputTicks:1,viewTicks:1,jitterTicks:1},steady:{inputTicks:1,viewTicks:1}}
export const modes=['clean','view','short','fixed','combined']
export function schedule(seed,n,roster=training,links=modes,maps=['standard','danny'],limit=1500){
  if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||seed<980000000||seed+links.length*maps.length*n>983000000)
    throw Error('Expected Lee seed block and positive count')
  const out=[]
  for(const mode of links)for(const map of maps){
    if(!profiles[mode])throw Error('Unknown channel '+mode)
    for(let i=0;i<n;i++)for(const [enemy,rival] of Object.entries(roster))for(const seat of [0,1])
      out.push({seed:seed+i,mode,map,enemy,rival,seat,limit})
    seed+=n
  }
  return out
}
if(!isMainThread)parentPort.on('message',({player,job})=>{
  const {mode,map,seed,seat,rival,enemy,limit}=job
  const {ticks,result,hp,timeout}=stress({condition:map,transport:profiles[mode],seed,seat,limit,policies:[player,rival]})
  parentPort.postMessage({seed,seat,condition:mode+'/'+map,mode,map,enemy,ticks,result,timeout,hp})
})
export async function pool(task,deadline=Infinity){
  const workers=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||2),Number(process.env.S4_WORKERS||Infinity))
  if(!Number.isInteger(workers)||workers<1)throw Error('Invalid worker count')
  const farm=Array.from({length:workers},()=>new Worker(new URL(import.meta.url)))
  const usage={jobs:0,ticks:0,ms:0,workers},start=performance.now()
  async function play(players,jobs){
    const names=Object.keys(players),out=Object.fromEntries(names.map(name=>[name,[]]))
    let k=0
    await Promise.all(farm.map(async w=>{
      while(k<jobs.length*names.length&&performance.now()<deadline){
        const i=k++,j=i%jobs.length,id=names[Math.floor(i/jobs.length)]
        w.postMessage({player:players[id],job:jobs[j]})
        const [row]=await once(w,'message')
        out[id][j]=row
        usage.jobs++;usage.ticks+=row.ticks
      }
    }))
    usage.ms=performance.now()-start
    return k===jobs.length*names.length?out:null
  }
  try{return await task(play,usage)}finally{await Promise.all(farm.map(w=>w.terminate()))}
}
export function report(rows,base){
  const summary={}
  const names=key=>[...new Set(rows.map(g=>g[key]))]
  const group=(key,test)=>{
    const a=rows.filter(test),b=base?.filter(test)
    if(!a.length)return
    const q=summary[key]=summarize(a)
    if(b){
      q.delta=interval(a,b)
      q.changed=a.filter((r,i)=>r.result!==b[i].result||r.ticks!==b[i].ticks||r.hp.some((v,j)=>v!==b[i].hp[j])).length
    }
  }
  group('All',()=>true)
  for(const mode of names('mode')){
    group(mode,r=>r.mode===mode)
    for(const id of names('enemy'))group(mode+'/'+id,r=>r.mode===mode&&r.enemy===id)
  }
  for(const enemy of names('enemy'))group(enemy,r=>r.enemy===enemy)
  return summary
}
if(import.meta.main&&isMainThread){
  const seed=980000000,n=4
  await pool(async(play,usage)=>{
    const {rows}=await play({rows:Tidal},schedule(seed,n))
    console.log(JSON.stringify({seed,n,modes,usage,rows,summary:report(rows)}))
  })
}
