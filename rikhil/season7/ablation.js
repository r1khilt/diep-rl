// Benchmark saved on-policy checkpoints on a schedule separate from their
// selection panels. Compare actions to the exact controller with no brain.
import {save,read,count} from '../season6/common.js'
import {types} from './builds.js'
import {interval} from './stats.js'
const {results,records,selected}=read('runs/s7/ppoeval.json')
const entries=[]
for(const [id,{archive,plain,trained}] of Object.entries(results)){
  const {iter,history,usage,samples}=read('runs/s7/'+id+'.json')
  const pick=archive[0].id
  const by=records.filter(r=>r.label===id)
  const a=by.find(r=>r.id===trained.id).rows,b=by.find(r=>r.id===plain.id).rows
  const build=selected[id].build
  const enemies=[...new Set(a.map(x=>x.enemy))]
  const splits=enemies.map(name=>{
    const before=count(b.filter(r=>r.enemy===name)),after=count(a.filter(r=>r.enemy===name))
    return {name,before,after}
  })
  const title=id[0].toUpperCase()+id.slice(1,-1)
  entries.push({title,build,tank:types[build.tank].name,training:usage.jobs,steps:usage.ticks,decisions:samples,
    snapshots:archive.toSorted((a,b)=>a.id-b.id).map(r=>r.points),update:(pick+1)*Math.ceil(iter/5),
    plain,trained,difference:interval(a,b),splits})
}
entries.sort((u,v)=>v.trained.points-u.trained.points)
save('dashboard/s7-ppo.json',entries)
for(const r of entries)console.log(r.title,r.trained.w,r.trained.l,r.trained.d,...['mean','lo','hi'].map(k=>(100*r.difference[k]).toFixed(2)))
