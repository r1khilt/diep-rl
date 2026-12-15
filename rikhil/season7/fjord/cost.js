// Feed all controllers the same pilot observations. Time decisions separately
// so the two network evaluations are not hidden by a low per-frame average.
import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {config} from './recipe.js'
import {variants,controllers,unpack} from './archive.js'
import {packet} from './data.js'
import {route,decide} from './index.js'

const quantile=(a,q)=>a.toSorted((a,b)=>a-b)[Math.floor(a.length*q)]
export function time(stage='pilot',rounds=5){
  assert.ok(['pilot','train'].includes(stage)&&Number.isInteger(rounds)&&rounds>=3)
  const c=config('dev'),q=packet('dev',0)
  const samples=[]
  for(const r of q.records)for(const [i,node] of r.history.entries())
    if(node)samples.push([+!!i,unpack(node[1]),i?i-1:0])
  const models={Rapid5:c.pilot},costs={},rules={}
  for(const v of variants){
    const {Fitted}=controllers(stage,v)
    models[v]=route(c.pilot,Fitted)
    rules[v]=Fitted
    costs[v]={cpu:[],wall:[],check:[]}
  }
  for(let k=-1;k<rounds;k++)for(let i=0;i<variants.length;i++){
    const id=variants[(k+1+i)%variants.length],out=costs[id],ys=[]
    const start=process.cpuUsage()
    for(const [t,h,a] of samples){
      const before=performance.now()
      ys.push(decide(rules[id],t,h,a))
      if(k>=0)out.wall.push(1000*(performance.now()-before))
    }
    const {user,system}=process.cpuUsage(start)
    if(k<0)out.check=ys
    else{
      assert.deepEqual(ys,out.check)
      out.cpu.push((user+system)/samples.length)
    }
  }
  const results={}
  for(const [v,{wall,cpu}] of Object.entries(costs))
    results[v]={medianCPU:quantile(cpu,.5),medianWall:quantile(wall,.5),p95:quantile(wall,.95),p99:quantile(wall,.99),cpu}
  const data=streams(Object.keys(c.bench),2128000000,c.bench,c.pilot,c.conditions)
  return {stage,main:measure(data,models,rounds),choice:{units:'microseconds per decision',rounds,n:samples.length,results}}
}
if(import.meta.main){
  const p=time(process.argv[2])
  save('season7/fjord/'+p.stage+'-cost.json',p)
  console.log('frames',p.main.frames,'choices',p.choice.n)
  for(const [id,x] of Object.entries(p.main.results))console.log(id,x.medianCPU,x.p99,p.choice.results[id]?.medianCPU)
}
