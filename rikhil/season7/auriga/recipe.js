import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes,check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {measure,streams} from '../polar/cost.js'
import {Vortex,Halo} from '../plover/recipe.js'
import {field,Strand} from '../strand/study.js'
import {Haven2} from '../sirocco/recipe.js'
import {trainingLines} from '../sundial/pressure.js'
import {rivals} from '../gust/recipe.js'
import {actor} from '../spindrift/index.js'
import {inspect} from '../swash/fit.js'
import {monsoon} from '../monsoon/playable.js'
import {compose} from './index.js'
import {prepare,auriga} from './playable.js'

const archive=read('season7/monsoon/fit.json')
const {models:{Swash,Attention}}=inspect()
export const Locked=monsoon(Vortex,archive),Adjust=prepare(Vortex)
export const Auriga=auriga(Vortex,Swash,archive)
export const Simple=compose(Adjust,'linear')
export const Brief=compose(prepare(Vortex,Attention),'linear')
export const Forecast=compose(Adjust)
export const Selector=prepare(Vortex,Swash,archive)
export const Dodge=compose(Adjust,'none')
export const Vision=compose(Adjust,'neural',false)
export const Light=auriga(Vortex,Swash)
export const Alert=auriga(Vortex,Attention,archive)
export const actors={Haven2,Vortex,Halo,Strand,Adjust,Locked,Simple,Brief,Auriga,Forecast,Selector,Dodge,Vision,Light,Alert}
const primary={Haven2,Vortex,Halo,Strand,Simple,Auriga}
const make=(seed,n,bench,conditions,players=primary,limit=1500)=>({seed,n,limit,bench,conditions,players})
const pick=keys=>Object.fromEntries(keys.map(k=>[k,field[k]]))
const odd=['lag1','lag3','lag5','lag7','lag9','nearOdd','mid','thin','displaced','longView']
const half=['half','near','far','sampled'],gaps=['short','jitter','burst','loss','uneven']
const regular=['center','arena','physics','clean','open']
const focused=pick(['GunnerTrapper','Hunter','Twin','Rocketeer','Factory','SpreadShot'])
const custom={
  Crawl:actor({speed:1,turn:-.45}),Hide:actor({speed:0,lead:.18}),
  Tilt:actor({speed:2,turn:-.8,move:1}),Shift:actor({speed:1,move:1,close:.22}),
  Park:actor({speed:0,regen:1}),Deep:actor({speed:2,regen:1,lead:.17}),
  Rise:actor({speed:0,move:2}),Pass:actor({speed:1,move:2,range:310})
}
const mirrors={...custom,Strand,Haven2,Halo,Vortex}
const varied=rivals(['GunnerTrapper','Hunter','Predator','Auto5','MachineGun','Twin','Triplet','Overlord',
  'PentaShot','Rocketeer','AutoGunner','Hybrid'],1792800000,4)
const league=trainingLines()
const trial={Vortex,Locked,Simple,Auriga}
export const panels={
  start:make(1792000000,2,{...focused,Crawl:custom.Crawl},['burst','half','lag5','clean'],trial),
  target:make(1792010000,4,rivals(['GunnerTrapper'],1792810000,3),['burst','uneven','near','lag5'],{Vortex,Adjust,Simple,Forecast,Auriga}),
  counter:make(1792020000,3,custom,['jitter','loss','burst'],{Vortex,Dodge,Auriga}),
  regular:make(1792030000,8,field,regular),
  gaps:make(1792040000,8,field,gaps),
  half:make(1792050000,10,field,half),
  offsets:make(1792060000,4,field,odd,{Haven2,Vortex,Locked,Simple,Auriga}),
  changes:make(1792070000,4,varied,Object.keys(modes),{Haven2,Vortex,Strand,Simple,Auriga}),
  league:make(1792080000,4,league,Object.keys(modes),{Haven2,Vortex,Strand,Simple,Auriga}),
  delivery:make(1792090000,5,league,odd,{Haven2,Vortex,Locked,Simple,Auriga}),
  slow:make(1792100000,24,mirrors,gaps,{Vortex,Strand,Adjust,Dodge,Auriga}),
  fan:make(1792110000,24,mirrors,half,{Vortex,Strand,Locked,Selector,Alert,Auriga}),
  time:make(1792120000,4,varied,odd,{Vortex,Locked,Adjust,Forecast,Light,Auriga}),
  gunner:make(1792130000,12,rivals(['GunnerTrapper'],1792820000,12),[...half,...gaps,...odd],
    {Vortex,Locked,Simple,Vision,Forecast,Auriga}),
  mixed:make(1792140000,4,varied,[...gaps,...half,...odd],{Haven2,Vortex,Simple,Brief,Auriga})
}
export function report(k,base='Vortex',q=read('season7/auriga/'+k+'.json')){
  const c=panels[k],g=check(c,q)
  assert.ok(g[base])
  for(const [id,r] of Object.entries(g)){
    const {after:a,delta:d,changed,tickChanges}=table(r,g[base],c.seed,false)
    console.log(k,id,base,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changed,tickChanges)
  }
}
if(import.meta.main){
  const [op,base,...items]=process.argv.slice(2)
  if(op==='report')items.forEach(k=>report(k,base))
  else if(op==='cost'){
    const traces=streams(Object.keys(focused),1792900000,focused,Vortex,['clean','jitter','burst','half','lag5'])
    save('season7/auriga/cost.json',measure(traces,primary,7))
  }else await experiment('auriga',panels)
}
