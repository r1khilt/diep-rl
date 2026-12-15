import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {verify,screen,confirm,targets,settings,prior,Fast,Selective} from './recipe.js'
import {check,run} from '../polar/bench.js'
import {entireField} from '../sextant/panel.js'
import {estimate} from '../polar/score.js'
import {conversion} from '../orrery/report.js'
import {types} from '../builds.js'

const others=Object.fromEntries(Object.entries(entireField).filter(([k])=>!targets.includes(k)))
export const controls={seed:1660300000,n:2,limit:900,conditions:[...settings,'jitter','short'],
  bench:others,players:{Keep:prior,Fast,Selective}}
export const studies={screen,verify,controls,confirm}
export function compare(key,q){
  const c=studies[key],all=check(c,q)
  const results={}
  const tally=a=>{
    const {w,l,d,mean,starts}=estimate(a,null,true,c.seed,1)
    return {w,l,d,mean,starts}
  }
  for(const k of Object.keys(all).slice(1)){
    const pair=(a,b)=>({observed:tally(a),prior:tally(b),
      delta:estimate(a,b,true,c.seed),...conversion(a,b)})
    const cell=fn=>pair(all[k].filter(fn),all.Keep.filter(fn))
    const axis=field=>Object.fromEntries([...new Set(all.Keep.map(g=>g[field]))].map(v=>[v,cell(g=>g[field]===v)]))
    let off=0
    for(const [i,row] of q.records[k].entries())if(row.some((v,j)=>v!==q.records.Keep[i][j]))off++
    const changed=key==='verify'?cell(g=>!targets.includes(g.enemy)):null
    const summary={all:cell(()=>true),classes:axis('tank'),conditions:axis('condition'),changed,off}
    results[k]=summary
  }
  return results
}
if(import.meta.main){
  const [key,cmd]=process.argv.slice(2),c=studies[key]
  assert.ok(Object.hasOwn(studies,key))
  const path='runs/s7/trellis-'+key
  const q=cmd==='run'?await run(c,path+'.json'):read(path+'.json')
  const table=compare(key,q)
  save(path+'-report.json',table)
  for(const [k,r] of Object.entries(table)){
    const view=s=>[s.observed.w,s.observed.l,s.observed.d,...[s.observed.mean,s.delta.mean,s.delta.lo,s.delta.hi].map(x=>(100*x).toFixed(2))].join(' ')
    console.log(k,view(r.all),'changed records',r.off)
    if(r.changed)console.log('mutations',view(r.changed))
    for(const [id,s] of Object.entries(r.classes))if(s.changed||s.tickChanges)console.log(types[id].name,view(s),s.tickChanges)
  }
}
