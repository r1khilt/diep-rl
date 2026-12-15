import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Rapid5} from '../sundial/speed.js'

export function equip(w,opt){
  assert.ok(w.build.tank===42&&!w.overlook)
  return {...w,overlook:{...opt}}
}
export const options={
  Aim:{drive:0},Follow:{aim:0},Direct:{},Cover:{avoid:1.2},
  Trail:{avoid:1.2,prior:1},Early:{avoid:1.2,phase:'before'},
  Search:{avoid:1.2,phase:'after',prior:1},Cross:{avoid:1.2,cross:.85},
  Guard:{avoid:1.2,aim:0,drive:0,trust:1,prior:1}
}
export const players=Object.fromEntries([['Rapid5',Rapid5],...Object.entries(options).map(([k,p])=>[k,equip(Rapid5,p)])])
const focus=['Predator','Hunter','Sniper','Rocketeer','Triplet','Destroyer']
const more=['Hybrid','Annihilator','PentaShot','Auto5','Streamliner','Ranger','Twin','Sprayer']
const base=Object.fromEntries(focus.map(k=>[k,entireField[k]]))
const small=['clean','sampled','burst','open']
const mixed=['center','arena','physics','jitter','uneven','half','far','short','near','loss']
const make=(seed,n,bench,conditions,ids=Object.keys(players))=>({seed,n,bench,conditions,limit:1500,
  players:Object.fromEntries(ids.map(k=>[k,players[k]]))})
const finalists=['Rapid5','Cover','Guard','Early']
export const panels={
  screen:make(2135010000,2,base,small),
  outside:make(2135020000,2,rivals(focus,2135800000,2),small,finalists),
  inside:make(2135030000,2,base,mixed,finalists),
  other:make(2135040000,2,rivals(more,2135810000,1),small,finalists)
}
export function report(k){
  const c=panels[k],p=read('season7/overlook/'+k+'.json')
  const rows=check(c,p)
  console.log(k,p.usage)
  for(const [id,v] of Object.entries(rows)){
    const {after:a,delta:d,changed,tickChanges}=table(v,rows.Rapid5,c.seed,false)
    console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changed,tickChanges)
  }
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3))report(k)
  else await experiment('overlook',panels)
}
