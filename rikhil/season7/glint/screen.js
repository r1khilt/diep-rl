import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {duel} from '../../season6/duel.js'
import {stress} from '../transfer/stress.js'
import {profiles} from '../squint/games.js'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import assert from 'node:assert/strict'

export function extract(source){
 const roster={}
 for(const {policy:p} of source.screen)
   if(![42,52].includes(p.build.tank))roster[types[p.build.tank].name]=p
 return roster
}
export function screenConfig(){
 const roster=read('season7/glint/roster.json')
 const actor={...read('models/aurora.json'),lens:{mode:'learned',net:read('season7/lens/network.json')}}
 return {roster,actor,modes:['standard','open','lag','arrival','burst','half'],limit:1250}
}
export function run({seed,seat,enemy,condition},config){
 const job={seed,seat,policies:[config.actor,config.roster[enemy]],limit:config.limit}
 const q=Object.hasOwn(profiles,condition)?stress({...job,transport:profiles[condition]}):duel({...job,condition})
 return {seed,seat,enemy,condition,ticks:q.ticks,result:q.result,hp:q.hp}
}
if(!isMainThread&&workerData?.glintScan)parentPort.on('message',q=>parentPort.postMessage(run(q,workerData.glintScan)))

export async function scan(cfg,seed,n,names){
 const enemies=names??Object.keys(cfg.roster),{modes,limit}=cfg
 assert.ok(seed>=1380000000&&seed+n*modes.length*enemies.length<=1390000000&&n>=1)
 const jobs=[]
 let k=seed
 for(const enemy of enemies)for(const condition of modes)for(let j=0;j<n;j++){
   for(const seat of [0,1])jobs.push({seed:k,seat,condition,enemy})
   k++
 }
 const count=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||2))
 const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),{workerData:{glintScan:cfg}}))
 const records=[],start=performance.now(),usage={workers:count,ticks:0,jobs:0}
 let index=0
 try{
  await Promise.all(workers.map(async w=>{
   while(index<jobs.length){
     const i=index++
     w.postMessage(jobs[i])
     const [q]=await once(w,'message')
     records[i]=q
     usage.ticks+=q.ticks;usage.jobs++
     if(usage.jobs%96===0)console.log(usage.jobs,usage.ticks,Math.round(performance.now()-start))
   }
  }))
 }finally{await Promise.all(workers.map(w=>w.terminate()))}
 usage.ms=Math.round(performance.now()-start)
 return {seed,n,modes,enemies,limit,records,usage}
}
if(isMainThread&&import.meta.main){
 const [name,seed,n,subset]=process.argv.slice(2)
 assert.match(name,/^glint-[a-z0-9-]+$/)
 const cfg=screenConfig(),data=await scan(cfg,+seed,+n,subset?.split(','))
 save('runs/s7/'+name+'.json',data)
 for(const enemy of data.enemies){
   const rows=data.records.filter(r=>r.enemy===enemy)
   const [w,l,d]=[1,-1,0].map(k=>rows.filter(q=>q.result===k).length)
   if(l||d)console.log(enemy,w,l,d,rows.map(q=>'−·+'[q.result+1]).join(''))
 }
 console.log(data.usage)
}
