import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {path,vortex,feeds} from './game.js'
import {panel,check} from './run.js'
import {equip} from './index.js'
import {Lumen} from '../lumen/recipe.js'

export function ledger(){
  const all={}
  for(const key of ['survey','collection','guard','screen','confirm','duel']){
    const q=read(path(key))
    const list=Array.isArray(q)?q.map(r=>r.ticks):q.rows.flatMap(row=>Object.values(row.out).map(r=>r[1]))
    assert.ok(list.every(t=>Number.isSafeInteger(t)&&t>0&&t<=1500))
    all[key]={jobs:list.length,ticks:list.reduce((sum,t)=>sum+t,0)}
  }
  return all
}
export function comparison(){
  const data=read(path('duel'))
  check('duel',data)
  const {roster:bench}=panel('duel')
  const players={Vortex:vortex,Selene:equip(vortex),Layer:equip(Lumen),Press:equip(vortex,{pressure:true})}
  const step=feeds.length
  const spec={seed:data.rows[0].job.seed,n:2,limit:1500,bench,conditions:feeds,players,model:digest(read(path('model')))}
  const games={}
  for(const id of Object.keys(players))games[id]=feeds.flatMap(condition=>
    data.rows.filter(({job})=>job.condition===condition).map(({job,out})=>{
      const [result,ticks]=out[id]
      return {...job,result,ticks}
    }))
  return {games,step,spec}
}
