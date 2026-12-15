import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {read,save} from '../../season6/common.js'

// Time the complete controller on matching delivered camera streams. Only
// Intercept generates the streams so these are off-policy timings.
export function measure(spec){
  const make=duelWorker(),pilot=spec.models.Intercept,streams=[]
  const seed=1279900000,rounds=5
  for(let i=0;i<4;i++){
    const enemy=spec.rivals[spec.train[i]],condition=i%2?'physics':'standard'
    const sim=make(options(seed+i,condition),'center',[pilot.build,enemy.build])
    const a=createAgent(pilot,3000),b=createAgent(enemy,3000),frames=[]
    let [f,g]=sim.observe()
    for(let t=0;t<320&&f.alive&&g.alive;t++){
      frames.push(f)
      ;[f,g]=sim.step([a(f),b(g)])
    }
    streams.push(frames)
  }
  const names=Object.keys(spec.models),records={}
  const decisions=streams.reduce((s,q)=>s+q.length,0)
  for(let j=-1;j<rounds;j++)for(let i=0;i<names.length;i++){
    const name=names[(i+j+names.length)%names.length]
    const rows=records[name]??={us:[],wall:[]}
    const pilots=streams.map(()=>createAgent(spec.models[name],3000))
    const spent=process.cpuUsage()
    const wall=[]
    for(const [k,frames] of streams.entries()){
      const agent=pilots[k]
      for(const f of frames){
        const start=performance.now()
        agent(f)
        wall.push((performance.now()-start)*1000)
      }
    }
    const {user,system}=process.cpuUsage(spent)
    if(j>=0){
      rows.us.push((user+system)/decisions)
      rows.wall.push(...wall)
    }
  }
  const quantile=(x,p)=>x.sort((a,b)=>a-b)[Math.floor(p*x.length)]
  const costs=Object.fromEntries(names.map(k=>{
    const {us,wall}=records[k]
    return [k,{medianRunCPU:quantile(us,.5),medianWall:quantile(wall,.5),p95Wall:quantile(wall,.95),p99Wall:quantile(wall,.99)}]
  }))
  return {seed,decisions,rounds,units:'microseconds per delivered frame',costs}
}
if(import.meta.main){
  const dir='season7/orbitals/work/'
  const cost=measure(read(dir+'confirm-in.json'))
  console.table(cost.costs)
  save(dir+'cost.json',cost)
}
