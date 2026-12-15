// Same equipped stat and same frozen network. Compare interventions
// after seeing large incoming objects, or waiting for a smaller stream.
import {experiment} from '../polar/experiment.js'
import {rivals} from '../gust/recipe.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {allocation,player} from './recipe.js'
import {make} from './cross.js'
import {entireField} from '../sextant/panel.js'
import {modes} from '../polar/bench.js'
import {read} from '../../season6/common.js'

export function protect(policy,gate='rapid',warm=72){
  return {...policy,trim:{...policy.trim,gate,warm}}
}
const Hybrid5=make('trim',5,Haven2),Haven5=player(allocation(5),{},Haven2)
const Light=protect(Hybrid5,'light'),Stream=protect(Hybrid5,'stream')
const Large=protect(Hybrid5,'large'),Rapid=protect(Hybrid5,'rapid')
const risk=['Annihilator','Destroyer','Rocketeer','Hybrid','Predator']
const stalled=['Twin','TwinFlank','TripleTwin','MachineGun','FlankGuard','Triplet','PentaShot']
const variants=(seed,n)=>rivals([...risk,...stalled],seed,n)
const varied=['center','half','jitter','burst','sampled']
const design=(seed,n,bench,players,conditions=varied)=>({seed,n,bench,players,conditions,limit:1500})
const asSpeed=level=>{
  const base=make('trim',level,Variable)
  return {['Base'+level]:player(allocation(level),{},Variable),
    ['Rapid'+level]:protect(base,'rapid'),['Wait'+level]:protect(base,'rapid',240)}
}
const {SpreadShot,Factory,...field}=entireField
const actual={...field,Factory:read('season7/school/local.json'),SpreadShot:Haven2}
export const panels={
  fender:design(1787500000,2,variants(1788280000,1),{Haven5,Hybrid5,Light,Stream}),
  fade:design(1787510000,3,variants(1788285000,1),{Haven5,Hybrid5,Large,Rapid}),
  fendercheck:design(1787600000,6,variants(1788290000,3),
    {Haven5,Hybrid5,Large,Rapid,Wait:protect(Hybrid5,'rapid',240)},[...varied,'open','loss','physics']),
  fenderfield:design(1787700000,4,actual,{Haven2,Variable,...asSpeed(5),...asSpeed(6)},Object.keys(modes))
}
if(import.meta.main)await experiment('ballast',panels)
