// Transfer two earlier Hunter and Predator corrections to the current pilot.
// Only observations can trigger a correction. The match runner does not pass
// class, delivery settings, time limit or a game identifier into the policy.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {check,modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'

export const Vortex=read('models/vortex.json')
assert.equal(digest(Vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
export function halo(override,root=Vortex){
  const {pilot}=root,{ballast}=pilot,old=ballast.pilot
  assert.ok(old.haloaim.cadence)
  const inner={...old,haloaim:{...old.haloaim,...override}}
  return {...root,pilot:{...pilot,ballast:{...ballast,pilot:inner}}}
}
export function auk(options,root=Vortex){
  return {...root,pilot:{...root.pilot,auk:{...options,volley:true}}}
}
const merged=read('season7/auk/merge-local.json')
const local=read('season7/auk/local.json')
const {predict,...movement}=merged
export const Halo=halo({cadence:false})
export const Momentum=auk(local),Route=auk(merged)
export const Aim=auk({keep:true,predict}),Step=auk(movement)
export const Plover=halo({third:true})
export const initial={Vortex,Halo,Momentum,Route,Aim,Step}
const half=['half','near','far','sampled']
const classes=['Predator','Hunter']
const make=(seed,n,bench,players,conditions=Object.keys(modes))=>({seed,n,bench,players,conditions,limit:1500})
const focused={Vortex,Halo}
const outside=Object.fromEntries(Object.entries(entireField).filter(([k])=>!classes.includes(k)))
export const panels={
  refine:make(1789080000,8,rivals(classes,1789705000,8),{Vortex,Halo,Plover},half),
  safety:make(1789090000,3,outside,{Vortex,Plover},half),
  confirm:make(1789040000,10,rivals(classes,1789703000,8),focused,half),
  guard:make(1789050000,3,outside,focused,half),
  fixed:make(1789060000,36,{Hunter:entireField.Hunter,Predator:entireField.Predator},focused,half),
  simple:make(1789070000,4,rivals(classes,1789704000,4),focused,
    ['open','center','physics','clean','arena','jitter','uneven','burst','loss','short']),
  scout:make(1789000000,3,rivals(classes,1789700000,3,true),initial,half),
  sight:make(1789010000,4,rivals(classes,1789701000,3),initial,['open','clean','center','burst','jitter']),
  shift:make(1789020000,8,rivals(classes,1789702000,6),initial),
  other:make(1789030000,3,outside,initial,half)
}
export function summary(c,g,base='Vortex'){
  const groups=[...new Set(Object.values(c.bench).map(w=>w.build.tank))]
  for(const id of Object.keys(g)){
    const {after:a,delta:d}=table(g[id],g[base],c.seed,false)
    const means=groups.length>5?[]:groups.map(k=>{
      const xs=g[id].filter(r=>r.tank===k)
      return k+'='+(xs.reduce((s,r)=>s+r.result+1,0)*50/xs.length).toFixed(2)
    })
    console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(v=>(100*v).toFixed(3)),...means)
  }
}
if(import.meta.main){
  const [op,...args]=process.argv.slice(2)
  if(op==='report')for(const k of args){
    const c=panels[k]
    console.log(k)
    summary(c,check(c,read('season7/plover/'+k+'.json')))
  }
  else await experiment('plover',panels)
}
