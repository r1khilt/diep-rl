import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
import {checked} from '../matched.js'

// Same seed is shared across every enemy within each Focus layout.
// Cluster both seats and all enemy repeats together before resampling.
export function subgroups(raw){
  const players={Intercept:1,Medium:1,Orbitals:1,NoAction:1}
  const modes=['standard','physics','arena','open']
  const names=['Intercept','Orbitals','NoAction','Response','Flow','Current','Shadow','Squall']
  const bench=Object.fromEntries(names.map(n=>[n,1]))
  const input={bench,modes,players,detail:true}
  const by=checked(raw,input,{...input,seed:1350000000,n:24,limit:1500})
  assert.equal(raw.usage.jobs,6144)
  const select=fn=>{
    const a=by.Orbitals.filter(fn),b=by.NoAction.filter(fn),c=by.Intercept.filter(fn)
    return {n:a.length,conditional:interval(a,c,2000,1449900000),
      marginal:interval(b,c,2000,1449900001),action:interval(a,b,2000,1449900002)}
  }
  return {all:select(()=>true),forecast:select(g=>names.slice(0,4).includes(g.enemy)),
    other:select(g=>names.slice(4).includes(g.enemy)),
    ...Object.fromEntries(modes.map(m=>[m,select(g=>g.condition===m)])),
    ...Object.fromEntries(names.map(n=>[n,select(g=>g.enemy===n)]))}
}
if(import.meta.main){
  const result=subgroups(read('runs/s7/focus-medium.json'))
  const fmt=r=>[r.mean,r.lo,r.hi].map(v=>(100*v).toFixed(2)).join(' ')
  for(const [k,v] of Object.entries(result))console.log(k,v.n,fmt(v.conditional),fmt(v.marginal),fmt(v.action))
}
