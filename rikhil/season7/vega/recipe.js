import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {field,Strand,actors} from '../strand/study.js'
import {rivals} from '../gust/recipe.js'
import {trainingLines} from '../sundial/pressure.js'
import {Lumen} from '../lumen/recipe.js'
import {Kepler} from '../kepler/recipe.js'
import {Shield} from '../kepler/phase.js'
import {names,playable} from './playable.js'

export const lineup=Object.fromEntries(names.map(k=>[k,playable(k,read)]))
const {Vega,VegaStrand,VegaTwo,VegaOne,VegaZero,VegaFull,VegaWide,VegaStraight,VegaReserve}=lineup
export const Constant={...VegaStrand,vega:{...VegaStrand.vega,choice:'constant'}}
const pilots={Lumen,Shield,Vega,Strand,VegaStrand}
const changed={VegaStrand,VegaStraight,Constant,VegaWide,VegaReserve,VegaFull}
const armors={Vega,VegaZero,VegaOne,VegaTwo,VegaStrand}
const split=['lag3','lag5','lag7','lag9','displaced','mid','thin','longView']
const even=['lag4','lag6','lag8','lag10','nearEven','longEven','twinDelay']
const short=['half','near','far','sampled']
const regular=['center','open','clean','arena','physics']
const varied=['burst','short','loss','uneven','jitter']
const names12=['Triplet','Hunter','Auto5','GunnerTrapper','Annihilator','Rocketeer','PentaShot','Overlord',
  'Predator','Twin','SpreadShot','Factory']
const subset=Object.fromEntries(names12.map(k=>[k,field[k]]))
const league=trainingLines()
const mirrors=Object.fromEntries(Object.entries(league).filter(([,p])=>p.build.tank===42))
const special=rivals(names12.slice(0,-2),1792480000,4)
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  first:panel(1792400000,2,subset,['lag5','lag8','longView'],pilots),
  choice:panel(1792401000,2,subset,['lag3','thin','lag6','longEven'],changed),
  speed:panel(1792402000,2,subset,['clean','burst','lag7','lag10'],armors),
  peers:panel(1792403000,2,mirrors,['clean','jitter','near','lag3','lag8'],armors),
  joint:panel(1792404000,2,league,['lag1','lag6','lag9','longEven'],{Kepler,Shield,Vega,VegaStrand}),
  broad:panel(1792410000,5,field,split,pilots),
  timing:panel(1792413000,5,field,even,pilots),
  evolve:panel(1792416000,5,league,split,pilots),
  late:panel(1792419000,5,league,even,pilots),
  change:panel(1792422000,5,special,[...split,...even],changed),
  ordinary:panel(1792426000,8,league,regular,armors),
  gaps:panel(1792429000,8,league,varied,armors),
  basic:panel(1792432000,8,league,short,{...armors,VegaFull}),
  fixed:panel(1792435000,5,field,[...regular,...varied],armors),
  opponents:panel(1792438000,7,mirrors,[...split,...even,...short],armors),
  uneven:panel(1792441000,5,league,[...even,...split],armors)
}
export function report(k,base){
  const c=panels[k],games=check(c,read('season7/vega/'+k+'.json'))
  base??=Object.keys(games)[0]
  assert.ok(games[base])
  for(const [id,rows] of Object.entries(games)){
    const {after:a,delta:d}=table(rows,games[base],c.seed,false)
    const {interval}=cluster(rows,games[base],c.seed)
    console.log(k,id,base,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi,interval.lo,interval.hi].map(x=>(x*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const reels=streams(['Hunter','GunnerTrapper','Factory','SpreadShot','Overlord','Twin'],
      1792490000,field,actors.Vortex,['lag3','lag8','near','clean','burst'])
    save('season7/vega/cost.json',measure(reels,{...pilots,Kepler,VegaStraight},7))
  }else await experiment('vega',panels)
}
