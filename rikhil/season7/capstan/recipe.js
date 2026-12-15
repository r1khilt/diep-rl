import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {modes,plan} from '../polar/bench.js'
import {digest} from '../matched.js'
import {conditions,opponents} from '../sextant/recipe.js'
import {entireField} from '../sextant/panel.js'
import {rivals} from '../orrery/recipe.js'
import {Orrery} from '../orrery/repair.js'
export {Orrery}
const switchback=read('season7/switchback/local.json')
const updraft=read('season7/updraft/pilot.json').model
const scale=read('season7/sextant/scale.json')
export const withScale=(pilot,mode=scale.out.selected)=>{
  const actor=scale.actors[mode]
  assert.equal(digest(actor),scale.out.evidence[mode].hash)
  return {...pilot,sextant:{...actor,requireNarrow:'offset'}}
}
export const Timing={...Orrery,switchback}
export const Pursuit={...Orrery,updraft}
export const Capstan={...Orrery,switchback,updraft}
export const Scaled=withScale(Capstan)
const Fresh=withScale(Orrery)
const targeted=['Twin','Triplet','TriAngle','Booster']
const panel=(seed,n,bench,players,variants=conditions)=>({seed,n,bench,players,conditions:variants,limit:1500})
const all=Object.keys(modes)
export const trials={
  isolate:panel(1573000000,6,rivals(targeted,1578610000,2,true),{Orrery,Timing,Pursuit,Capstan}),
  timing:panel(1573100000,12,rivals(targeted,1578620000,4),{Orrery,Capstan},all),
  // Earlier architectures on the same pilot. The offset check is identical.
  scale:panel(1573200000,12,opponents(3,false,50),
    {Orrery,Table:withScale(Orrery,'family'),Mean:withScale(Orrery,'mean_gru'),Fresh}),
  // Changed opponent variants and the six delivery modes outside training.
  stress:panel(1573300000,16,opponents(4,false,60),{Orrery,Fresh},
    all.filter(k=>!conditions.includes(k))),
  cross:panel(1573400000,6,entireField,{Orrery,Capstan,Fresh,Scaled}),
  field:panel(1573500000,12,entireField,{Orrery,Scaled},all)
}
if(import.meta.main){
  console.log('Frozen candidate',digest(Scaled))
  for(const [k,c] of Object.entries(trials))
    console.log(k,plan(c).length*Object.keys(c.players).length,digest(c))
}
