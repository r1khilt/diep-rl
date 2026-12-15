import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {shuffled} from '../../season4/net.js'
import {actions,inputs} from './index.js'
import {fit,select} from './ridge.js'
import {sample} from './sampler.js'

if(!isMainThread){
  parentPort.on('message',q=>parentPort.postMessage(sample(workerData,q)))
}else await train()

async function train(){
  const [name,file]=process.argv.slice(2),c=read(file)
  const {seed,starts,arms,alternatives,regret,maxIndex,rivals,modes,batch}=c
  if(!/^regret[\w.-]*$/.test(name)||seed<860000000||seed+starts>870000000||
    ![seed,starts,alternatives,batch,regret.stride,c.horizon].every(n=>Number.isInteger(n)&&n>0)||
    !Number.isInteger(maxIndex)||maxIndex<0||!arms.every(a=>Number.isInteger(a)&&a>0&&a<actions.length)||
    alternatives>arms.length||new Set(arms).size!==arms.length)throw Error('Invalid paired schedule')
  const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
  const schedule=Array.from({length:starts},(_,i)=>{
    const index=Math.floor(random()*(maxIndex+1)),cut=regret.warm+index*regret.stride+c.grace
    const choices=Array.from(shuffled(arms.length,random),k=>arms[k]).slice(0,alternatives)
    return {seed:seed+i,seat:i%2,enemy:pick(Object.keys(rivals)),mode:pick(modes),index,cut,choices}
  })
  const workers=Math.max(1,Math.min(Number(process.env.S4_MAX_WORKERS||2),Number(process.env.S4_WORKERS||Infinity),availableParallelism()))
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:c}))
  const started=Date.now(),usage={workers,jobs:0,ticks:0,ms:0,skipped:0,prefixes:0,verifiedFrames:0}
  const replay=[],path='runs/s7/'+name+'.json'
  const stats=()=>{
    const byArm=arms.map(code=>{
      const rows=replay.flatMap(g=>g.labels.filter(l=>l.code===code).map(l=>({x:g.x,...l})))
      const n=rows.length
      const mean=k=>n?rows.reduce((s,r)=>s+r[k],0)/n:0
      return {code,n,gain:mean('y'),points:mean('score'),...n&&{network:fit(rows,inputs,c.lambda)}}
    })
    const models=byArm.filter(q=>q.n).map(({code,network})=>({code,...network}))
    const counts=actions.map(()=>0)
    for(const g of replay)counts[select(models,g.x,c.penalty,c.threshold)]++
    const model={...c.pilot,regret:{...regret,models,penalty:c.penalty,threshold:c.threshold}}
    return {model,counts,byArm:byArm.map(({network,...r})=>r)}
  }
  try{
    for(let start=0;start<starts;start+=batch){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const stop=Math.min(starts,start+batch),results=[]
      let i=start
      await Promise.all(pool.map(async w=>{
        while(i<stop){
          const k=i++
          w.postMessage(schedule[k])
          ;[results[k-start]]=await once(w,'message')
        }
      }))
      for(const row of results){
        usage.jobs+=row.games;usage.ticks+=row.ticks
        if(row.skipped){usage.skipped++;continue}
        usage.prefixes+=row.labels.length;usage.verifiedFrames+=(row.at+1)*row.labels.length
        replay.push(row)
      }
      usage.ms=Date.now()-started
      const last=stop===starts||Boolean(c.seconds&&usage.ms>=1000*c.seconds)
      if(start===0||last||(start/batch+1)%5===0){
        if(last&&!replay.length)throw Error('No matched decisions')
        const current=stats()
        console.log(stop,usage.jobs,usage.ticks,Math.round(usage.ms/1000),usage.prefixes,current.counts)
        save(path,{seed,starts,done:stop,matched:replay.length,usage,...current})
      }
      if(last)break
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
