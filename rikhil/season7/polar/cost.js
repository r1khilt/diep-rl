// Off-policy timing. The designated pilot generates all streams so the
// controllers face identical visible objects, frame gaps and event counts.
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {save} from '../../season6/common.js'
import {receiver} from '../transfer/stress.js'
import {Aurora,Polar,Full} from './recipe.js'
import {modes} from './bench.js'
import {delayed} from '../tern/feeds.js'

export function streams(enemies=['Intercept','Wide','Quay','AutoFive'],first=1340400000,bench=Full,pilot=Aurora,feeds=['center','near','short','burst'],horizon=600){
  assert.ok(Number.isSafeInteger(horizon)&&horizon>0&&horizon<=3000)
  const make=duelWorker(),out=[]
  for(const enemy of enemies)for(const mode of feeds){
    const seed=first+out.length,foe=bench[enemy]
    const {condition,transport={}}=modes[mode]??delayed[mode]
    const {inputTicks=0,viewTicks=0,jitterTicks=0}=transport
    const opts={...options(seed,condition),inputTicks,viewTicks,jitterTicks}
    const layout={danny:'spread',open:'spread',arena:'arena'}[condition]??'center'
    const sim=make(opts,layout,[pilot.build,foe.build])
    const frames=[]
    const peers=[pilot,foe].map((w,i)=>{
      const act=createAgent(w,opts.side)
      return receiver(f=>{if(i===0)frames.push(f);return act(f)},seed,i,transport)
    })
    let observations=sim.observe(),ticks=0
    while(ticks<horizon&&sim.audit().every(q=>q.health>0)){
      observations=sim.step(peers.map((q,i)=>q.sample(observations[i],ticks)))
      ticks++
    }
    assert.ok(frames.length>0)
    out.push({seed,enemy,mode,side:opts.side,frames,ticks})
  }
  return out
}
export function measure(data,models={Aurora,Polar},rounds=6,factory=createAgent){
  const ids=Object.keys(models),records={}
  const frames=data.reduce((n,q)=>n+q.frames.length,0)
  for(let r=-1;r<rounds;r++)for(let i=0;i<ids.length;i++){
    const id=ids[(i+r+ids.length)%ids.length]
    const calls=data.map(q=>factory(models[id],q.side))
    const values=records[id]??={cpu:[],wall:[]},times=[]
    const start=process.cpuUsage()
    for(const [j,stream] of data.entries())for(const f of stream.frames){
      const at=performance.now()
      calls[j](f)
      times.push((performance.now()-at)*1000)
    }
    const {user,system}=process.cpuUsage(start)
    if(r<0)continue
    values.cpu.push((user+system)/frames)
    values.wall.push(...times)
  }
  const q=(a,p)=>a.sort((a,b)=>a-b)[Math.floor(p*a.length)]
  const results={}
  for(const id of ids){
    const {cpu,wall}=records[id]
    results[id]={cpu:cpu.slice(),medianCPU:q(cpu,.5),medianWall:q(wall,.5),p95:q(wall,.95),p99:q(wall,.99)}
  }
  return {node:process.version,arch:process.arch,platform:process.platform,units:'microseconds per delivered frame',
    rounds,frames,streams:data.map(({frames,...q})=>({...q,n:frames.length})),results}
}
if(import.meta.main){
  const result=measure(streams())
  save('runs/s7/polar-speed.json',result)
  console.log(result.frames,result.results)
}
