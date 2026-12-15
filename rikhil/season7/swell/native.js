// Same two-camera adapter, independent setup streams, game loop and delay
// checks as the fairness round robin. Every candidate plays the identical
// panel and schedule. Each start belongs to one opponent in both seats.
import {isMainThread,Worker,workerData,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {runner} from '../fairness/round.js'
import {compileAway} from '../away.js'
import {summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {variants} from './variants.js'

if(!isMainThread){
  const {source,players,limit,settle}=workerData
  const run=runner(players,limit,settle,source)
  parentPort.on('message',job=>parentPort.postMessage(run(job)))
}else{
  const [name='swell-native',begin='941500000',count='2',list='Helm,Swell,Guide,Sight',panel='Summit,Sparrow,Bolt',flag='native']=process.argv.slice(2)
  const seed=+begin,n=+count,limit=2250,settle=flag==='settled',enemies=panel.split(','),ids=list.split(',')
  if(!/^swell[\w.-]*$/.test(name)||seed<941500000||!Number.isInteger(seed)||!Number.isInteger(n)||n<1||
     seed+n*enemies.length>942000000||!['native','settled'].includes(flag)||ids[0]!=='Helm')throw Error('Invalid Swell native schedule')
  const players=Object.fromEntries([...new Set([...ids,...enemies])].map(id=>{
    if(!Object.hasOwn(variants,id))throw Error('Unknown policy '+id)
    return [id,variants[id]]
  }))
  const source=compileAway()
  const workers=Math.min(2,Number(process.env.S4_MAX_WORKERS)||2,Number(process.env.S4_WORKERS)||2)
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{players,limit,settle,source}}))
  const records={},reports={},start=Date.now(),usage={workers,jobs:0,ticks:0,ms:0}
  const tasks=enemies.map((enemy,i)=>({enemy,condition:'native',seed:seed+n*i}))
  try{
    for(const a of ids){
      const jobs=tasks.flatMap(q=>Array.from({length:2*n},(_,i)=>({a,b:q.enemy,seed:q.seed+(i>>1),seat:i%2})))
      const rows=records[a]=[]
      let index=0
      await Promise.all(pool.map(async worker=>{
        while(index<jobs.length){
          const i=index++,job=jobs[i]
          worker.postMessage(job)
          const [g]=await once(worker,'message')
          const {a,b,seed,seat}=g
          assert.deepEqual({a,b,seed,seat},job)
          rows[i]={...g,enemy:b}
          usage.jobs++
          usage.ticks+=g.ticks
        }
      }))
      for(const [i,g] of rows.entries()){
        const first=records.Helm[i&~1]
        assert.deepEqual([g.side,g.starts],[first.side,first.starts],'Mismatched setup')
      }
      const by=Object.fromEntries(enemies.map(e=>[e,summarize(rows.filter(g=>g.enemy===e))]))
      const result=reports[a]={...summarize(rows),by,delta:transitions(rows,records.Helm,seed)}
      usage.ms=Date.now()-start
      console.log(a,result.w,result.l,result.d,Object.values(by).map(q=>q.w+'/'+q.l),Math.round(usage.ms/1000)+'s')
      save('runs/s7/'+name+'.json',{seed,n,tasks,limit,settle,players,usage,reports,records})
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
