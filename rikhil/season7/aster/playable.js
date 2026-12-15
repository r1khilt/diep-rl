import {playable as vega} from '../vega/playable.js'
import {equip} from './index.js'
const variants={Aster:['VegaWide'],AsterFive:['Vega'],AsterFull:['VegaFull'],AsterNarrow:['VegaStrand'],
  AsterRim:['VegaWide','rim'],AsterMap:['VegaWide','map'],AsterAim:['VegaWide','aim'],AsterFree:['VegaWide','free'],
  AsterMapFive:['Vega','map'],AsterRimFive:['Vega','rim'],AsterAimFive:['Vega','aim'],
  AsterDamped:['VegaWide','damped'],AsterHistory:['VegaWide','history']}
export const names=Object.keys(variants)
export function playable(id,read){
  if(!Object.hasOwn(variants,id))throw Error('Unknown Aster pilot')
  const [p,mode]=variants[id]
  return equip(vega(p,read),mode)
}
