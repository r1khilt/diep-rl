// Use the same timing measurement on even and odd offsets. The controller
// sees only its delivered observations, including under delay-only controls.
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {field} from '../strand/study.js'
import {rivals} from '../gust/recipe.js'
import {trainingLines} from '../sundial/pressure.js'
import {actors} from '../auriga/recipe.js'
import {make} from '../lumen/index.js'
import {Lumen} from '../lumen/recipe.js'
import {delayedPilot} from '../tern/index.js'
import {load} from './fit.js'
import {equip} from './index.js'
import {report} from './recipe.js'

const {Auriga,Vortex}=actors
const basic={parity:'all',until:12},extended={...basic,narrow:true}
export const Frozen=delayedPilot(Vortex,'Frozen')
export const Linear=make(Auriga,basic),Lunar=make(Auriga,{...basic,motion:Lumen.lumen.motion})
export const Bright=make(Auriga,{...extended,motion:Lumen.lumen.motion})
export const Both=equip(Auriga,load().models.both,{rule:basic})
export const Mixed=equip(Auriga,load(true).models.both,{rule:basic})
export const Extended=equip(Auriga,load(true).models.both,{rule:extended})
export const Solis=equip(Lumen,load(true).models.both,{rule:{...extended,parity:'even',from:6}})
export const Shield=equip(Lumen,load(true).models.both,{rule:{...extended,parity:'even',from:6},risk:.8})
export const players={Lumen,Frozen,Linear,Lunar,Bright,Both,Mixed,Extended}
const slim={Lumen,Frozen,Linear,Lunar,Mixed}
const even=['lag4','lag6','lag8','lag10','nearEven','longEven','twinDelay']
const original=['half','near','sampled','far']
const odd=['lag1','lag3','lag5','lag7','lag9','nearOdd','mid','thin','displaced','longView']
const names=['Hunter','Twin','Sprayer','Auto5','Triplet','PentaShot','Overlord','GunnerTrapper','SpreadShot','Factory']
const subset=Object.fromEntries(names.map(k=>[k,field[k]]))
const changed=rivals(['Hunter','Twin','Sprayer','Auto5','Triplet','PentaShot','Overlord','GunnerTrapper',
  'Rocketeer','Gunner','Hybrid','Skimmer'],1799370000,3)
const league=trainingLines()
const panel=(seed,n,bench,conditions,arms=slim)=>({seed,n,bench,conditions,players:arms,limit:1500})
export const panels={
  broader:panel(1799268000,2,field,['lag4','lag8','twinDelay'],{Lumen,Solis,Shield}),
  unsampled:panel(1799269000,2,league,['lag6','lag10','longEven'],{Lumen,Solis,Shield}),
  anchor:panel(1799270000,4,field,[...even,...odd],{Vortex,Lumen,Solis,Shield,Extended}),
  standard:panel(1799274000,4,league,[...original,'clean','jitter','burst','lag3','lag7'],{Lumen,Solis,Shield}),
  hold:panel(1799277000,4,league,even,{Lumen,Mixed,Extended,Solis,Shield}),
  optical:panel(1799250000,2,subset,['lag4','lag8','twinDelay'],players),
  routine:panel(1799251000,2,subset,original,{Lumen,Linear,Lunar,Mixed}),
  delay:panel(1799252000,4,field,even),
  rivals:panel(1799254000,4,league,even),
  timing:panel(1799256000,4,changed,even,players),
  clean:panel(1799258000,5,field,original,{Lumen,Lunar,Both,Mixed}),
  older:panel(1799260000,4,changed,odd,{Lumen,Linear,Lunar,Both,Mixed,Extended}),
  olderleague:panel(1799262000,4,league,odd,{Lumen,Linear,Both,Mixed,Extended}),
  regular:panel(1799264000,4,league,original,{Lumen,Lunar,Both,Mixed})
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')for(const k of keys)report(k,'Lumen',panels[k])
  else await experiment('kepler',panels)
}
