import assert from 'node:assert/strict'
import {isMainThread,Worker,parentPort} from 'node:worker_threads'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {read,save,file} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {baseline} from './linear.js'
const names=['Linear','Protected','Coast']
if(!isMainThread){
  const make=duelWorker()
  parentPort.on('message',task=>{
    const {pilot,rival,kind,limit,seed,seat,condition,enemy}=task
    const layout={arena:'arena',open:'spread'}[condition]??'center'
    const builds=[pilot.build,rival.build]
    const sim=make(options(seed,condition),layout,seat?builds.reverse():builds)
    const side=sim.profile.side
    const agents=[baseline(pilot,side,createAgent(pilot,side),kind),createAgent(rival,side)]
    if(seat)agents.reverse()
    let frames=sim.observe(),ticks=0,state=sim.audit()
    while(ticks<limit&&state[0].health>0&&state[1].health>0){
      frames=sim.step([agents[0](frames[0]),agents[1](frames[1])])
      ticks++;state=sim.audit()
    }
    if(seat)state.reverse()
    const hp=state.map(g=>g.health)
    const result=Number(hp[0]>0)-Number(hp[1]>0)
    parentPort.postMessage({kind,seed,seat,condition,enemy,ticks,hp,result,timeout:hp[0]>0&&hp[1]>0})
  })
}
export async function ablate(spec,confirmation){
  const {analyze,schedule}=await import("./evaluate.js")
  assert.ok(confirmation.done)
  assert.deepEqual(analyze(spec,confirmation.records),confirmation.stats)
  const jobs=schedule(spec).flatMap(s=>[0,1].flatMap(seat=>names.map(kind=>({
    ...s,seat,kind,pilot:spec.models.SafeStill,rival:spec.rivals[s.enemy],limit:spec.limit}))))
  const workers=Array.from({length:3},()=>new Worker(new URL(import.meta.url)))
  const rows=[]
  const start=performance.now()
  let next=0
  try{
    await Promise.all(workers.map(async w=>{
      while(next<jobs.length){
        if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
        const i=next++
        w.postMessage(jobs[i])
        const [g]=await once(w,'message')
        if(g.kind==='Coast'){
          const signature=q=>[q.seed,q.seat,q.condition,q.enemy,q.ticks,q.hp,q.result,q.timeout]
          assert.deepEqual(signature(g),signature(confirmation.records.Coast[Math.floor(i/3)]))
        }
        rows[i]=g
        if(i%48===0)console.log(i,Math.round((performance.now()-start)/1000))
      }
    }))
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
  const usage={workers:3,jobs:jobs.length,ticks:rows.reduce((s,q)=>s+q.ticks,0),ms:performance.now()-start}
  const scores={}
  for(const k of names){
    const games=rows.filter(g=>g.kind===k)
    const diff=interval(confirmation.records.Intercept,games,4000,spec.seed)
    scores[k]={...summarize(games),versus:diff,returns:games.map(g=>g.result)}
  }
  return {usage,seed:spec.seed,scores}
}
if(isMainThread&&import.meta.main){
  const [name,packet,confirmation]=process.argv.slice(2)
  assert.match(name,/^intercept-[a-z0-9-]+$/)
  const result=await ablate(read(packet),read(confirmation))
  save('runs/s7/'+name+'.json',result)
  console.log(result.usage)
  for(const [id,q] of Object.entries(result.scores))console.log(id,q.w,q.l,q.d,q.versus)
}
