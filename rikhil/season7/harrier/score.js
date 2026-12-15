import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
import {plan} from './run.js'
export const load=name=>read('season7/harrier/'+name+'.json')
export function rows({spec,records}){
  const jobs=plan(spec)
  assert.equal(jobs.length,records.length)
  return jobs.map((job,i)=>{
    const [result,ticks]=records[i]
    assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=1500)
    return {...job,result,ticks,condition:job.rate}
  })
}
export function scores(data){
  const games=rows(data)
  const output={}
  for(const rate of ['fast','slow']){
    const group=games.filter(g=>g.rate===rate)
    const named=name=>group.filter(g=>g.name===name)
    const points=list=>list.reduce((s,g)=>s+(1+g.result)/2,0)/list.length
    output[rate]=Object.entries(data.spec.arms[rate]).map(([name,policy])=>{
      const list=named(name)
      return {name,policy,points:points(list),byEnemy:data.spec.enemies.map(e=>points(list.filter(g=>g.enemy===e)))}
    }).sort((a,b)=>b.points-a.points)
  }
  return output
}
if(import.meta.main)for(const [rate,items] of Object.entries(scores(load(process.argv[2]))))
  console.table(items.map(({name,points,byEnemy})=>({rate,name,points,...byEnemy})))
export function report(data){
  const games=rows(data),out={}
  for(const rate of ['fast','slow'])for(const panel of ['training','unseen',...data.spec.enemies]){
    const seen=['Quay','Pincer','Scaled']
    const group=games.filter(g=>g.rate===rate&&(panel==='training'?seen.includes(g.enemy):
      panel==='unseen'?!seen.includes(g.enemy):panel===g.enemy))
    const result={}
    const named=name=>group.filter(g=>g.name===name)
    for(const name of ['Harrier','Polar','Bastion']){
      const list=named(name),w=list.filter(g=>g.result===1).length,d=list.filter(g=>g.result===0).length
      result[name]={w,d,l:list.length-w-d,score:(w+d/2)/list.length}
      if(name!=='Harrier')result[name].delta=interval(named('Harrier'),list,4000,data.spec.seed)
    }
    out[rate+'-'+panel]=result
  }
  return out
}
