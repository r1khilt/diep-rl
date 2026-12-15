// Native two-camera confirmation uses the same balanced runner as Swell.
import {isMainThread,Worker,workerData,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {runner} from '../fairness/round.js'
import {compileAway} from '../away.js'
import {variants} from '../swell/variants.js'
import {compact} from '../ripple/report.js'
import {analyze} from '../swell/report.js'

if(!isMainThread){
  const run=runner(workerData.players,2250,false,workerData.source)
  parentPort.on('message',task=>parentPort.postMessage(run(task)))
}else{
  const [name='veto-native',begin='942800000',count='6',file='season7/veto/local.json']=process.argv.slice(2)
  const seed=+begin,n=+count,enemies=['Summit','Sparrow','Bolt','Echo']
  if(!/^veto[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed<942800000||seed+n*4>942900000||!Number.isInteger(n)||n<1)
    throw Error('Invalid native schedule')
  const input=read(file),Learned=input.best??input
  const {model,...fixed}=Learned.veto
  if(!model||fixed.enabled&&!fixed.enabled.includes('stable'))throw Error('Expected a sampled Veto')
  const {swell,ripple}=fixed,{veto,...core}=Learned
  const Ribbon={...core,ripple,swell}
  assert.deepEqual(Ribbon,variants.Ribbon)
  const Forced={...Learned,veto:{...fixed,constant:true}}
  const players={Ribbon,Learned,Forced,...Object.fromEntries(enemies.map(k=>[k,variants[k]]))}
  const tasks=enemies.map((enemy,i)=>({enemy,seed:seed+i*n,condition:'native'}))
  const source=compileAway()
  const workers=Math.min(2,Number(process.env.S4_MAX_WORKERS)||2,Number(process.env.S4_WORKERS)||2)
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{players,source}}))
  const records={},start=Date.now(),usage={workers,jobs:0,ticks:0}
  try{
    for(const a of ['Ribbon','Learned','Forced']){
      const jobs=tasks.flatMap(q=>Array.from({length:n*2},(_,j)=>({a,b:q.enemy,seat:j%2,seed:q.seed+(j>>1)})))
      let cursor=0
      const rows=records[a]=[]
      await Promise.all(pool.map(async worker=>{
        while(cursor<jobs.length){
          const i=cursor++,job=jobs[i]
          worker.postMessage(job)
          const [g]=await once(worker,'message')
          const {a,b,seat,seed}=g
          assert.deepEqual({a,b,seat,seed},job)
          rows[i]={...g,enemy:b}
          usage.jobs++;usage.ticks+=g.ticks
        }
      }))
      for(const [i,g] of rows.entries()){
        const ref=records.Ribbon[i&~1]
        assert.deepEqual([g.side,g.starts],[ref.side,ref.starts])
      }
      usage.ms=Date.now()-start
      console.log(a,usage)
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  const out={...compact({n,tasks,records,usage}),limit:2250}
  const report=analyze(out,'Learned').native
  for(const [name,q] of Object.entries(report))console.log(name,q.score,q.comparison?.points)
  save('runs/s7/'+name+'.json',{out,report,Learned})
}
