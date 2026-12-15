import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {builds} from '../lagoon/build.js'
import {training,held,regular} from '../shoal/probe.js'
import {names} from './tactics.js'

export const fixed=(pilot,i,j=i,span=82)=>({pilot,build:pilot.build,towline:{fixed:[i,j],span}})
export function screen(pilot){
  return Object.fromEntries(names.map((k,i)=>[k,i?fixed(pilot,i):pilot]))
}
const make=(seed,n,pilot,bench,conditions=regular)=>({seed,n,bench,conditions,players:screen(pilot),limit:1500})
const {Vortex,Two,One}=builds
export const panels={
  trial:make(1797000000,4,Vortex,training),
  two:make(1797010000,4,Two,training),
  one:make(1797020000,4,One,training),
  cross:make(1797030000,4,Vortex,held),
  half:make(1797040000,6,Vortex,training,['near','sampled','half','far'])
}
export function report(k) {
  const c=panels[k],g=check(c,read('season7/towline/'+k+'.json'))
  for(const [id,r] of Object.entries(g)){
    const {after:a,delta:d,changed}=table(r,g.Keep,c.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(2)),changed)
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else await experiment('towline',panels)
}
