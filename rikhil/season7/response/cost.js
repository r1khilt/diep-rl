import assert from 'node:assert/strict'
import {cpus} from 'node:os'
import {read,save} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {predict,choose} from './index.js'

const quantile=(xs,f)=>xs.sort((a,b)=>a-b)[Math.floor(xs.length*f)]
const distribution=xs=>({median:quantile(xs,.5),p95:quantile(xs,.95),p99:quantile(xs,.99)})
export function measure(c,response,ridge,fixed){
  const {response:p,...pilot}=response
  assert.deepEqual(pilot,c.pilot)
  const models={Intercept:pilot,Fixed:{...pilot,contact:{start:c.start,code:fixed}},Ridge:ridge,Response:response,
    Greedy:{...pilot,response:{...p,model:{...p.model,risk:0,margin:0}}}}
  const make=duelWorker(),streams=[],contexts=[],seed=1249900000
  for(let j=0;j<8;j++){
    const rival=Object.values(c.train)[j%4],condition=j<4?'standard':'physics'
    const sim=make(options(seed+j,condition),'center',[pilot.build,rival.build])
    const a=createAgent({...response,response:{...p,collect:true}},3000),b=createAgent(rival,3000)
    const baseline=createAgent(pilot,3000)
    let [f,g]=sim.observe()
    const stream=[]
    while(f.alive&&g.alive&&stream.length<480){
      stream.push(f)
      a(f)
      ;[f,g]=sim.step([baseline(f),b(g)])
    }
    streams.push(stream)
    const q=a.sample()
    if(q.x)contexts.push(q.x)
  }
  assert.ok(contexts.length)
  const names=Object.keys(models),frames=streams.reduce((s,f)=>s+f.length,0)
  const rows=Object.fromEntries(names.map(k=>[k,{cpu:[],wall:[]}]))
  for(let pass=-1;pass<names.length;pass++)for(let j=0;j<names.length;j++){
    const k=names[(pass+j+names.length)%names.length]
    const actors=streams.map(()=>createAgent(models[k],3000))
    const elapsed=[],begin=process.cpuUsage()
    for(const [i,stream] of streams.entries())for(const f of stream){
      const t=performance.now()
      actors[i](f)
      elapsed.push(1000*(performance.now()-t))
    }
    const {user,system}=process.cpuUsage(begin)
    if(pass<0)continue
    rows[k].cpu.push((user+system)/frames)
    rows[k].wall.push(...elapsed)
  }
  const timings=[]
  let checksum=0
  for(let k=0;k<1200;k++){
    const t=performance.now()
    checksum+=choose(predict(p.model,contexts[k%contexts.length]),p.model)
    if(k>=200)timings.push((performance.now()-t)*1000)
  }
  const results=Object.fromEntries(names.map(k=>[k,{medianRunCPU:quantile(rows[k].cpu,.5),
    ...distribution(rows[k].wall)}]))
  return {cpu:cpus()[0].model,node:process.version,units:'microseconds',seed,frames,rounds:names.length,
    results,ensembleDecision:distribution(timings),contexts:contexts.length,checksum}
}
if(import.meta.main){
  const result=measure(read('runs/s7/contact-pilot-in.json'),read('season7/response/local.json'),
    read('season7/contact/local.json'),read('season7/response/pilot.json').training.fixed)
  console.log(result)
  save('season7/response/cost.json',result)
}
