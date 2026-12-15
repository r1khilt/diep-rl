import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
import {digest} from '../matched.js'
import {trialsByName,roster,targets,Equinox,Solstice,path} from './recipe.js'

const primary=targets.map(k=>roster[k].build.tank)
export function score(games,ref='Solstice',id='Equinox',seed=1343800000){
  const candidate=games[id],control=games[ref]
  const cell=select=>{
    const a=candidate.filter(select),b=control.filter(select)
    const stats=rows=>{
      const {w,l,d,mean}=estimate(rows,null,true,seed,10)
      return {w,l,d,mean,timeouts:rows.reduce((n,g)=>n+g.timeout,0)}
    }
    const changes=a.filter((g,i)=>g.result!==b[i].result).length
    const lengths=a.filter((g,i)=>g.ticks!==b[i].ticks).length
    return {candidate:stats(a),control:stats(b),delta:estimate(a,b,true,seed),changes,lengths}
  }
  const group=key=>Object.fromEntries([...new Set(candidate.map(q=>q[key]))].map(k=>[k,cell(g=>g[key]===k)]))
  const out={all:cell(()=>true),byClass:group('tank'),byMode:group('condition')}
  if(candidate.some(g=>!primary.includes(g.tank))){
    out.other=cell(g=>!primary.includes(g.tank))
    out.targets=cell(g=>primary.includes(g.tank))
  }
  return out
}
export function analyze(key,packet){
  assert.ok(Object.hasOwn(trialsByName,key))
  const q=trialsByName[key],games=check(q,packet)
  const summary=score(games)
  const report={hash:packet.hash,usage:{jobs:packet.usage.jobs,ticks:packet.usage.ticks},...summary}
  if(key==='ablation'){
    report.arms={}
    for(const name of ['Trap','Halo']){
      const arm=score(games,'Solstice',name)
      const both=score(games,name)
      report.arms[name]={single:arm.all,extra:both.all}
    }
  }
  return report
}
export function describe(reports){
  const index={}
  for(const [name,packet] of Object.entries(reports))index[name]=analyze(name,packet)
  return {model:digest(Equinox),base:digest(Solstice),reports:index}
}
if(import.meta.main){
  const keys=process.argv.length>2?process.argv.slice(2):Object.keys(trialsByName)
  const data={}
  for(const k of keys){
    assert.ok(Object.hasOwn(trialsByName,k))
    data[k]=read(path(k)+'.json')
    const r=analyze(k,data[k])
    console.log(k,r.usage,r.all)
    if(r.arms)for(const [k,v] of Object.entries(r.arms))console.log(k,v.single.candidate.mean,'extra',v.extra.delta.mean)
    if(r.other)console.log('non-targets',r.other)
    for(const [name,q] of Object.entries(r.byClass))if(q.changes)console.log(name,q.changes,q.delta.mean)
  }
  if(process.argv.length===2){
    const result=describe(data)
    save('season7/equinox/primary.json',data)
    save('season7/equinox/results.json',result)
  }
}
