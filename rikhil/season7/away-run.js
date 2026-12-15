import {isMainThread,workerData,Worker,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {read,save,count} from '../season6/common.js'
import {compileAway,referee,classes,fastClasses} from './away.js'
import {availableParallelism} from 'node:os'
if(!isMainThread){
  const play=referee(workerData.source)
  parentPort.on('message',({id,...spec})=>parentPort.postMessage({...play({...spec,policy:workerData.roster[id]}),id}))
}else{
  const [run,config]=process.argv.slice(2)
  const {roster,seed,per=10,versus=0,delay=2,reference=false,settle=false,limit=2250,subset=classes,bothSeats=false}=read(config)
  const source=compileAway()
  const n=Math.max(1,Math.min(Number(process.env.S4_MAX_WORKERS||5),availableParallelism()))
  const workers=Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:{source,roster}}))
  const usage={workers:n,ticks:0,jobs:0,ms:0},rows=[],results={}
  try{
    for(const id of [...Object.keys(roster),...(reference?['Reference']:[])]){
      const jobs=[]
      for(let i=0;i<per;i++)for(const enemy of subset){
        for(const fast of fastClasses.includes(enemy)?[false,true]:[false]){
          jobs.push({id,enemy,fast,seed:seed+enemy*2000+Number(fast)*1000+i,delay,limit,settle,mode:id==='Reference'?'reference':'script'})
        }
      }
      if(id!=='Reference')for(let i=0;i<versus;i++)for(const mode of bothSeats?['final','reverse']:['final']){
        jobs.push({id,seed:seed+150000+i,delay,limit,settle,mode})
      }
      const out=[],start=performance.now()
      let index=0
      await Promise.all(workers.map(async worker=>{
        while(index<jobs.length){
          const k=index++
          worker.postMessage(jobs[k])
          ;[out[k]]=await once(worker,'message')
        }
      }))
      usage.ms+=performance.now()-start
      usage.jobs+=out.length
      usage.ticks+=out.reduce((s,r)=>s+r.ticks,0)
      rows.push(...out)
      const panel=out.filter(r=>r.mode==='script'||r.mode==='reference')
      const by=subset.map(t=>({tank:t,...count(panel.filter(r=>r.enemy===t))}))
      const mean=key=>by.reduce((s,r)=>s+(r.games?r[key]/r.games:0),0)/by.length
      const head=count(out.filter(r=>r.mode==='final'))
      const alternateDropped=out.reduce((a,r)=>a+(r.alternateDropped??0),0)
      if(alternateDropped)console.warn(id,alternateDropped,'alternate inputs unsupported by native simulator')
      const reversed=count(out.filter(r=>r.mode==='reverse'))
      results[id]={w:mean('w'),l:mean('l'),d:mean('d'),by,total:count(panel),head,reversed,alternateDropped}
      console.log(id,'class mean',mean('w').toFixed(4),mean('l').toFixed(4),mean('d').toFixed(4),'vs latest',head.w,head.l,head.d,usage.jobs,usage.ticks)
      if(reversed.games)console.log(id,'reversed',reversed.w,reversed.l,reversed.d)
      save('runs/s7/'+run+'.json',{seed,per,versus,delay,settle,bothSeats,usage,results,rows})
    }
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
}
