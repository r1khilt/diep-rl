import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {check} from '../polar/bench.js'
import {paired,brief,table} from '../polar/paired.js'
import {panels,corrected} from './recipe.js'

export function matrix(name,q){
  const c=panels[name]
  const reports=paired(c,q,'Windrose','Orrery')
  const {Orrery,Windrose}=check(c,q)
  const changed=new Set([...corrected,'SpreadShot'].map(k=>panels.short.bench[k].build.tank))
  function pack(a,b){
    const result={}
    for(const [i,r] of a.entries()){
      const row=result[r.tank]??={name:types[r.tank].name,expected:changed.has(r.tank),values:{}}
      const cell=row.values[r.condition]??=[0,0,0,0,0,0,0,0,0]
      cell[(b[i].result+1)*3+r.result+1]++
    }
    for(const [tank,row] of Object.entries(result)){
      assert.deepEqual(Object.keys(row.values),c.conditions)
      const all=Array(9).fill(0)
      for(const v of Object.values(row.values))for(const [i,n] of v.entries())all[i]+=n
      assert.deepEqual(all,reports.classes[tank].grid.flat())
    }
    return result
  }
  const expected=g=>changed.has(g.tank)
  const subset=take=>Windrose.some(take)?table(Windrose.filter(take),Orrery.filter(take),c.seed):null
  const other=subset(g=>!expected(g))
  const affected={}
  for(const [i,row] of q.records.Windrose.entries()){
    if(row.some((x,j)=>x!==q.records.Orrery[i][j])){
      const key=Windrose[i].enemy
      affected[key]=(affected[key]??0)+1
    }
  }
  const result={...reports,target:subset(expected),other,affected,rows:pack(Windrose,Orrery)}
  if(c.players.Renewal)result.renewal=paired(c,q,'Renewal','Windrose')
  return result
}
export function publish(ids){
  const packet={}
  for(const id of ids){
    assert.ok(id!=='smoke'&&Object.hasOwn(panels,id))
    const q=read('season7/windrose/'+id+'.json')
    const report=packet[id]=matrix(id,q)
    console.log(id)
    brief(report)
    if(report.renewal)brief(report.renewal)
    for(const side of ['target','other'])if(report[side])console.log(side,report[side].delta,report[side].changed)
    console.log('Changed terminal records',report.affected)
  }
  save('dashboard/s7-windrose.json',packet)
}
if(import.meta.main){
  const args=process.argv.slice(2)
  assert.ok(args.length)
  publish(args)
}
