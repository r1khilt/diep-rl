import assert from 'node:assert/strict'
import {check} from '../polar/bench.js'
import {interval} from '../stats.js'
import {digest} from '../matched.js'
import {read,save} from '../../season6/common.js'
import {recipe} from './recipe.js'
import {schedule} from './pilot.js'

const ids=['Facets','Lodestar','Marginal']
export function pilot(data){
  const q=recipe(),jobs=schedule(q),by={}
  assert.equal(data.hash,digest(q))
  assert.equal(data.usage.jobs,jobs.length*ids.length)
  let sum=0
  for(const id of ids){
    assert.equal(data.records[id].length,jobs.length)
    by[id]=jobs.map((g,i)=>{
      const [result,ticks,us,calls]=data.records[id][i]
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=q.limit)
      assert.ok(Number.isInteger(us)&&us>=0&&calls>0&&calls<=ticks)
      if(g.condition==='half')assert.equal(calls,Math.ceil(ticks/2))
      if(!['half','jitter'].includes(g.condition))assert.equal(calls,ticks)
      sum+=ticks
      return {...g,result,ticks,us,calls}
    })
  }
  assert.equal(sum,data.usage.ticks)
  return by
}

export function report(by){
  const groups={}
  for(const [label,include] of Object.entries({
    full:g=>!['half','jitter'].includes(g.condition),
    half:g=>g.condition==='half',jitter:g=>g.condition==='jitter',
    ...Object.fromEntries(['center','arena','physics','open'].map(m=>[m,g=>g.condition===m]))
  })){
    const stock=by.Facets.filter(include)
    groups[label]=Object.fromEntries(ids.map(id=>{
      const games=by[id].filter(include)
      const [w,d,l]=[1,0,-1].map(v=>games.filter(g=>g.result===v).length)
      const changed=games.filter((g,i)=>g.result!==stock[i].result||g.ticks!==stock[i].ticks).length
      const sum=k=>games.reduce((n,g)=>n+g[k],0)
      const delta=id==='Facets'?undefined:interval(games,stock,2000,1449900010)
      return [id,{w,d,l,points:(w+.5*d)/games.length,changed,delta,
        usPerCall:games[0].calls?sum('us')/sum('calls'):undefined}]
    }))
  }
  return groups
}
export function combine(){
  const by=Object.fromEntries(ids.map(k=>[k,[]]))
  let ticks=0,jobs=0
  for(let i=1;i<=6;i++){
    const q=recipe(i),data=read('runs/s7/lodestar-'+i+'.json')
    const games=check(q,data)
    for(const k of ids)by[k].push(...games[k])
    ticks+=data.usage.ticks
    jobs+=data.usage.jobs
  }
  return {jobs,ticks,groups:report(by)}
}
if(import.meta.main){
  if(process.argv[2]==='large'){
    const result=combine()
    save('runs/s7/lodestar-summary.json',result)
    console.log(result.jobs,result.ticks,result.groups.full)
  }else{
    const data=read('season7/lodestar/pilot.json')
    const {full,half,jitter}=report(pilot(data))
    console.log(data.usage,full,half,jitter)
  }
}
