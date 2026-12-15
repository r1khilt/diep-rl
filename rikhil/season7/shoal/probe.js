// Retest the older Factory specialist inside the deployed build.
// Keep the inner controller and vary only its activation and targeting.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {digest} from '../matched.js'

export const Vortex=read('models/vortex.json')
assert.equal(digest(Vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
const load=k=>read('season7/'+k+'/local.json')
export const School=load('school')
export const training={School,Kitehawk:load('kitehawk'),Osprey:load('osprey')}
export const held={Pincer:load('pincer'),Quay:load('quay'),Citadel:load('citadel'),Formation:load('formation'),
  Balanced:read('season7/quay/balanced.json'),Pursuit:read('season7/school/pursuit.json')}
export function retune(change,root=Vortex){
  const {pilot}=root,{ballast}=pilot,old=ballast.pilot
  assert.ok(old.bastion.onlyHalf)
  const inner={...old,bastion:{...old.bastion,onlyHalf:false,...change}}
  return {...root,pilot:{...pilot,ballast:{...ballast,pilot:inner}}}
}
export const Open=retune({}),Direct=retune({focus:0,lead:.8}),Early=retune({end:96})
export const Guard=retune({focus:1.7,cross:.65,minLead:.92,priority:.8})
export const Lead=retune({lead:.77,minLead:1.02,extra:1.2})
export const Still=retune({drive:0,focus:1.25,cross:.5,minLead:.92})
export const regular=['center','open','physics','clean','arena']
export const candidates={Vortex,Open,Direct,Guard,Lead,Still,Early}
export const make=(seed,n,bench,players,conditions=regular)=>({seed,n,bench,players,conditions,limit:1500})
export const panels={
  alone:make(1793000000,8,{School},candidates),
  compare:make(1793010000,6,training,candidates),
  second:make(1793020000,6,held,candidates),
  half:make(1793030000,6,training,candidates,['half','sampled','near','far'])
}
export function report(k,c,base='Vortex'){
  const g=check(c,read('season7/shoal/'+k+'.json'))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g[base],c.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),
      Object.keys(c.bench).map(e=>rows.reduce((s,r)=>s+(r.enemy===e?r.result+1:0),0)/2).join('/'))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')for(const k of keys)report(k,panels[k])
  else await experiment('shoal',panels)
}
