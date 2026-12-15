// Transfer the forecast choices to a new pilot, keeping all outer layers
// fixed. The test is separate from the earlier potential-outcome tables.
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {entireField} from '../sextant/panel.js'
import {Windrose} from '../windrose/recipe.js'
import {Align} from '../gust/field.js'
import {rivals} from '../orrery/recipe.js'
import {ids,conditions} from './engine.js'
const selected=read('season7/compassaim/replication.json').model
const old=read('season7/compassaim/pilot.json').model
const frame=read('season7/sonar/sonar-scale-frame.json')
export const Compass={...Windrose,compassAim:selected}
export const Frame={...Windrose,sonar:frame}
export const Coasting={...Windrose,compassAim:1}
export const Earlier={...Windrose,compassAim:old}
export const Guarded={...Windrose,compassAim:{...selected,irregularOnly:true}}
const all={Windrose,Compass,Coasting,Earlier,Frame}
const shortlist={Windrose,Compass,Earlier,Guarded}
const extended=Object.keys(modes)
const group=Object.keys(entireField).filter(k=>ids.includes(entireField[k].build.tank))
const bench=(seed,n)=>rivals(group,seed,n,false,entireField)
const panel=(seed,n,bench,players=all,modes=conditions)=>({seed,n,limit:1500,bench,players,conditions:modes})
export const panels={
  preflight:panel(1732410000,1,{PentaShot:entireField.PentaShot,Triplet:entireField.Triplet},shortlist,
    ['center','half','burst','loss']),
  breadth:panel(1732500000,10,entireField,shortlist,extended),
  shift:panel(1732600000,7,bench(1738500000,5),shortlist,extended),
  smoke:panel(1732100000,1,{Twin:entireField.Twin,Sniper:entireField.Sniper},all,['center','burst']),
  transfer:panel(1732200000,6,bench(1738300000,3)),
  field:panel(1732300000,8,entireField,{Windrose,Compass,Frame}),
  interaction:panel(1732400000,9,bench(1738400000,4),
    {Align,Combined:{...Align,compassAim:selected},Single:{...Align,sonar:frame}},
    ['uneven','burst','short','loss','jitter'])
}
if(import.meta.main)await experiment('compass',panels)
