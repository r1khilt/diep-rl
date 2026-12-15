import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {builds} from '../lagoon/build.js'
import {changeTracking} from '../plover/playable.js'
import {Haven2} from '../sirocco/recipe.js'
import {School} from '../school/independent.js'
import {entireField} from '../sextant/panel.js'
import {trainingLines} from '../sundial/pressure.js'
import {rivals} from '../gust/recipe.js'
import {experiment} from '../polar/experiment.js'
import {check,modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {streams,measure} from '../polar/cost.js'

const {id,selected}=read('season7/lagoon/local.json')
assert.equal(id,'Two')
const {Vortex,Two,One}=builds
export const Lagoon={...Two,lagoonPolicy:selected}
export const Strand=changeTracking(Lagoon,{cadence:false})
export const field={...entireField,Factory:School,SpreadShot:Haven2}
export const actors={Haven2,Vortex,Two,One,Lagoon,Strand}
const standard=['center','open','physics','clean','arena']
const uneven=['short','burst','uneven','loss','jitter']
const half=['half','sampled','near','far']
const selectedField=Object.fromEntries(['Factory','SpreadShot','Twin','Rocketeer','Triplet','PentaShot',
  'Predator','Hunter','MachineGun','GunnerTrapper'].map(k=>[k,field[k]]))
const lines=trainingLines()
const all=Object.keys(modes),reduced={Vortex,Two,Lagoon,Strand}
const focus=['Triplet','Twin','MachineGun','PentaShot','Predator','Hunter','Auto5',
  'Rocketeer','GunnerTrapper','Sprayer','Hybrid','AutoGunner']
const make=(seed,n,bench,conditions,players=actors)=>({seed,n,limit:1500,bench,conditions,players})
export const panels={
  first:make(1796000000,3,selectedField,['open','near','half','burst']),
  standard:make(1796010000,8,field,standard),
  varied:make(1796020000,8,field,uneven),
  half:make(1796030000,8,field,half),
  general:make(1796040000,6,rivals(focus,1796410000,4),all,reduced),
  other:make(1796050000,5,lines,all,{Haven2,...reduced}),
  mirrors:make(1796060000,12,{Vortex,Two,One,Haven2,Lagoon},all),
  factory:make(1796070000,9,Object.fromEntries(Object.entries(lines).filter(([,r])=>r.build.tank===52)),all),
  transfer:make(1796080000,6,rivals(['Hunter','Predator','Twin','MachineGun','Triplet','PentaShot'],1796420000,5),half,reduced)
}
export function report(k,c=panels[k]){
  const g=check(c,read('season7/strand/'+k+'.json'))
  for(const [id,r] of Object.entries(g)){
    const {after:a,delta:d}=table(r,g.Vortex,c.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
  }
  for(const [id,base] of [['Lagoon','Two'],['Strand','Lagoon']]){
    const d=table(g[id],g[base],c.seed,false).delta
    console.log(k,id,base,...[d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const traces=streams(Object.keys(selectedField),1796400000,selectedField,Vortex,['center','near','burst'])
    save('season7/strand/cost.json',measure(traces,actors,7))
  }else await experiment('strand',panels)
}
